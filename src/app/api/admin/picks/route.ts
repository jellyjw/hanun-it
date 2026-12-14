import { NextRequest, NextResponse } from 'next/server';
import { defaultPickTitle, isValidSlug, weekSlug } from '@/lib/picks';
import { dbErrorResponse, requireAdminService } from './shared';

export const dynamic = 'force-dynamic';

export async function GET() {
  const { service, error } = await requireAdminService();
  if (error) return error;

  const { data, error: dbError } = await service
    .from('weekly_picks')
    .select('id, slug, title, status, published_at, updated_at, items')
    .order('created_at', { ascending: false })
    .limit(100);
  if (dbError) return dbErrorResponse(dbError, '픽 목록을 불러오지 못했습니다.');

  return NextResponse.json({
    success: true,
    picks: (data ?? []).map(({ items, ...rest }) => ({ ...rest, itemCount: Array.isArray(items) ? items.length : 0 })),
  });
}

/** 이번 주 픽 초안을 만든다. 같은 주 슬러그가 이미 있으면 그 픽을 돌려준다. */
export async function POST(request: NextRequest) {
  const { service, error } = await requireAdminService();
  if (error) return error;

  const body = await request.json().catch(() => ({}));
  const slug = typeof body.slug === 'string' && body.slug ? body.slug.trim().toLowerCase() : weekSlug();
  if (!isValidSlug(slug)) {
    return NextResponse.json(
      { success: false, error: '주소(slug)는 영문 소문자, 숫자, -만 쓸 수 있어요.' },
      { status: 400 },
    );
  }

  const { data: existing, error: findError } = await service
    .from('weekly_picks')
    .select('id')
    .eq('slug', slug)
    .maybeSingle();
  if (findError) return dbErrorResponse(findError, '픽을 만들지 못했습니다.');
  if (existing) return NextResponse.json({ success: true, id: existing.id, existed: true });

  const { data, error: insertError } = await service
    .from('weekly_picks')
    .insert({ slug, title: defaultPickTitle(), intro: '', items: [] })
    .select('id')
    .single();
  if (insertError) return dbErrorResponse(insertError, '픽을 만들지 못했습니다.');

  return NextResponse.json({ success: true, id: data.id, existed: false });
}
