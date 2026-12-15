import { NextResponse } from 'next/server';
import { defaultSlug, textLength } from '@/lib/posts';
import { dbErrorResponse, requireAdminService } from './shared';

export const dynamic = 'force-dynamic';

export async function GET() {
  const { service, error } = await requireAdminService();
  if (error) return error;

  const { data, error: dbError } = await service
    .from('posts')
    .select('id, slug, title, content, category, series, tags, status, published_at, updated_at')
    .order('updated_at', { ascending: false })
    .limit(500);
  if (dbError) return dbErrorResponse(dbError, '글 목록을 불러오지 못했습니다.');

  const rows = data ?? [];
  return NextResponse.json({
    success: true,
    posts: rows.map(({ content, ...rest }) => ({ ...rest, textLength: textLength(content ?? '') })),
    // 에디터에서 시리즈 이름을 고를 수 있게
    series: Array.from(new Set(rows.map((row) => row.series).filter(Boolean))).sort(),
  });
}

/** 빈 초안을 만들고 id를 돌려준다. */
export async function POST() {
  const { service, error } = await requireAdminService();
  if (error) return error;

  const { data, error: insertError } = await service
    .from('posts')
    .insert({ slug: defaultSlug(), title: '' })
    .select('id')
    .single();
  if (insertError) return dbErrorResponse(insertError, '새 글을 만들지 못했습니다.');

  return NextResponse.json({ success: true, id: data.id });
}
