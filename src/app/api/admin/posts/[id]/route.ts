import { NextRequest, NextResponse } from 'next/server';
import {
  isPostCategory,
  isValidSlug,
  MAX_AUTHOR_LENGTH,
  MAX_CONTENT_LENGTH,
  MAX_SERIES_LENGTH,
  MAX_SUMMARY_LENGTH,
  MAX_TITLE_LENGTH,
  normalizeTags,
  validateForPublish,
  DEFAULT_AUTHOR,
  type Post,
} from '@/lib/posts';
import { dbErrorResponse, requireAdminService, revalidateBoard } from '../shared';

export const dynamic = 'force-dynamic';

type Params = { params: Promise<{ id: string }> };
type Service = NonNullable<Awaited<ReturnType<typeof requireAdminService>>['service']>;

function loadPost(service: Service, id: string) {
  return service.from('posts').select('*').eq('id', id).maybeSingle();
}

function cleanImageUrl(value: unknown): string | null {
  if (typeof value !== 'string') return null;
  const url = value.trim();
  return /^https:\/\/\S+$/.test(url) ? url.slice(0, 500) : null;
}

export async function GET(_request: NextRequest, { params }: Params) {
  const { service, error } = await requireAdminService();
  if (error) return error;
  const { id } = await params;

  const { data, error: dbError } = await loadPost(service, id);
  if (dbError) return dbErrorResponse(dbError, '글을 불러오지 못했습니다.');
  if (!data) return NextResponse.json({ success: false, error: '글을 찾을 수 없습니다.' }, { status: 404 });

  return NextResponse.json({ success: true, post: data });
}

/**
 * 저장. body: { title?, summary?, content?, slug?, tags?, series?, cover_image?, author_name?,
 *              action?: 'publish' | 'unpublish' }
 */
export async function PUT(request: NextRequest, { params }: Params) {
  const { service, error } = await requireAdminService();
  if (error) return error;
  const { id } = await params;
  const body = await request.json().catch(() => ({}));

  const { data: current, error: loadError } = await loadPost(service, id);
  if (loadError) return dbErrorResponse(loadError, '글을 불러오지 못했습니다.');
  if (!current) return NextResponse.json({ success: false, error: '글을 찾을 수 없습니다.' }, { status: 404 });

  const next: Post = { ...(current as Post) };
  if (typeof body.title === 'string') next.title = body.title.trim().slice(0, MAX_TITLE_LENGTH);
  if (typeof body.summary === 'string') next.summary = body.summary.trim().slice(0, MAX_SUMMARY_LENGTH);
  if (typeof body.content === 'string') next.content = body.content.slice(0, MAX_CONTENT_LENGTH);
  if (isPostCategory(body.category)) next.category = body.category;
  if (body.tags !== undefined) next.tags = normalizeTags(body.tags);
  if (body.series !== undefined) {
    const series = typeof body.series === 'string' ? body.series.trim().slice(0, MAX_SERIES_LENGTH) : '';
    next.series = series || null;
  }
  if (body.cover_image !== undefined) next.cover_image = cleanImageUrl(body.cover_image);
  if (typeof body.author_name === 'string') {
    next.author_name = body.author_name.trim().slice(0, MAX_AUTHOR_LENGTH) || DEFAULT_AUTHOR;
  }
  if (typeof body.slug === 'string' && body.slug.trim()) {
    const slug = body.slug.trim().toLowerCase();
    if (!isValidSlug(slug)) {
      return NextResponse.json(
        {
          success: false,
          error: '주소(slug)는 영문 소문자, 숫자, -만 쓸 수 있어요. (tags, category, series, new는 쓸 수 없어요)',
        },
        { status: 400 },
      );
    }
    next.slug = slug;
  }

  if (body.action === 'publish') {
    const problem = validateForPublish(next);
    if (problem) return NextResponse.json({ success: false, error: problem }, { status: 400 });
    next.status = 'published';
    next.published_at = next.published_at ?? new Date().toISOString();
  } else if (body.action === 'unpublish') {
    next.status = 'draft';
  }

  const { data: saved, error: updateError } = await service
    .from('posts')
    .update({
      title: next.title,
      summary: next.summary,
      content: next.content,
      category: next.category,
      slug: next.slug,
      tags: next.tags,
      series: next.series,
      cover_image: next.cover_image,
      author_name: next.author_name,
      status: next.status,
      published_at: next.published_at,
      updated_at: new Date().toISOString(),
    })
    .eq('id', id)
    .select('*')
    .single();
  if (updateError) {
    if (updateError.code === '23505') {
      return NextResponse.json({ success: false, error: '같은 주소(slug)의 글이 이미 있어요.' }, { status: 409 });
    }
    return dbErrorResponse(updateError, '저장하지 못했습니다.');
  }

  // 공개 상태였거나 공개 상태가 된 글은 공개 화면 캐시를 바로 갱신한다.
  if (current.status === 'published' || next.status === 'published') revalidateBoard();

  return NextResponse.json({ success: true, post: saved });
}

export async function DELETE(_request: NextRequest, { params }: Params) {
  const { service, error } = await requireAdminService();
  if (error) return error;
  const { id } = await params;

  const { data: current } = await loadPost(service, id);
  const { error: deleteError } = await service.from('posts').delete().eq('id', id);
  if (deleteError) return dbErrorResponse(deleteError, '삭제하지 못했습니다.');
  if (current?.status === 'published') revalidateBoard();

  return NextResponse.json({ success: true });
}
