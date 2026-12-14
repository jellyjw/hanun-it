import { NextRequest, NextResponse } from 'next/server';
import {
  attachArticles,
  isValidSlug,
  MAX_INTRO_LENGTH,
  MAX_TITLE_LENGTH,
  normalizeItems,
  validateForPublish,
  type WeeklyPick,
} from '@/lib/picks';
import { dbErrorResponse, requireAdminService, revalidatePicks } from '../shared';

export const dynamic = 'force-dynamic';

type Params = { params: Promise<{ id: string }> };

async function loadPick(service: NonNullable<Awaited<ReturnType<typeof requireAdminService>>['service']>, id: string) {
  return service.from('weekly_picks').select('*').eq('id', id).maybeSingle();
}

export async function GET(_request: NextRequest, { params }: Params) {
  const { service, error } = await requireAdminService();
  if (error) return error;
  const { id } = await params;

  const { data, error: dbError } = await loadPick(service, id);
  if (dbError) return dbErrorResponse(dbError, '픽을 불러오지 못했습니다.');
  if (!data) return NextResponse.json({ success: false, error: '픽을 찾을 수 없습니다.' }, { status: 404 });

  return NextResponse.json({ success: true, pick: await attachArticles(service, data as WeeklyPick) });
}

/**
 * 저장. body: { title?, intro?, slug?, items?, action?: 'publish' | 'unpublish' }
 * 공개(publish)할 때는 글 3개 이상, 글마다 추천 이유 20자 이상인지 확인한다.
 */
export async function PUT(request: NextRequest, { params }: Params) {
  const { service, error } = await requireAdminService();
  if (error) return error;
  const { id } = await params;
  const body = await request.json().catch(() => ({}));

  const { data: current, error: loadError } = await loadPick(service, id);
  if (loadError) return dbErrorResponse(loadError, '픽을 불러오지 못했습니다.');
  if (!current) return NextResponse.json({ success: false, error: '픽을 찾을 수 없습니다.' }, { status: 404 });

  const next: WeeklyPick = { ...(current as WeeklyPick) };
  if (typeof body.title === 'string') next.title = body.title.trim().slice(0, MAX_TITLE_LENGTH);
  if (typeof body.intro === 'string') next.intro = body.intro.trim().slice(0, MAX_INTRO_LENGTH);
  if (body.items !== undefined) next.items = normalizeItems(body.items);
  if (typeof body.slug === 'string' && body.slug.trim()) {
    const slug = body.slug.trim().toLowerCase();
    if (!isValidSlug(slug)) {
      return NextResponse.json(
        { success: false, error: '주소(slug)는 영문 소문자, 숫자, -만 쓸 수 있어요.' },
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

  const { error: updateError } = await service
    .from('weekly_picks')
    .update({
      title: next.title,
      intro: next.intro,
      items: next.items,
      slug: next.slug,
      status: next.status,
      published_at: next.published_at,
      updated_at: new Date().toISOString(),
    })
    .eq('id', id);
  if (updateError) {
    if (updateError.code === '23505') {
      return NextResponse.json({ success: false, error: '같은 주소(slug)의 픽이 이미 있어요.' }, { status: 409 });
    }
    return dbErrorResponse(updateError, '저장하지 못했습니다.');
  }

  // 공개 상태였거나 공개 상태가 된 픽은 공개 페이지 캐시를 바로 갱신한다.
  if (current.status === 'published' || next.status === 'published') {
    revalidatePicks(next.slug);
    if (current.slug !== next.slug) revalidatePicks(current.slug);
  }

  return NextResponse.json({ success: true, pick: await attachArticles(service, next) });
}

export async function DELETE(_request: NextRequest, { params }: Params) {
  const { service, error } = await requireAdminService();
  if (error) return error;
  const { id } = await params;

  const { data: current } = await loadPick(service, id);
  const { error: deleteError } = await service.from('weekly_picks').delete().eq('id', id);
  if (deleteError) return dbErrorResponse(deleteError, '삭제하지 못했습니다.');
  if (current?.status === 'published') revalidatePicks(current.slug);

  return NextResponse.json({ success: true });
}
