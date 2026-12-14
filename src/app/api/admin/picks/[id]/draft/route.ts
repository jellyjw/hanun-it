import { NextResponse } from 'next/server';
import { generatePickDraft, type DraftCandidate } from '@/lib/picks/draft';
import { PICK_ARTICLE_COLUMNS, type PickArticle } from '@/lib/picks';
import { SummarizerRateLimitError } from '@/lib/summarizer/summarizer';
import { EXCLUDED_SOURCES_FILTER, hasOriginalSummary } from '@/utils/articleQuality';
import { requireAdminService } from '../../shared';

export const dynamic = 'force-dynamic';
export const maxDuration = 60;

const CANDIDATE_LIMIT = 30;

/**
 * AI 초안: 최근 7일 국내 글 중 한눈IT 요약이 있는 글을 후보로 Gemini가 5개를 고르고 추천 이유 초안을 쓴다.
 * 저장하지 않고 편집 화면에 돌려준다. 운영자가 검토·수정한 뒤 공개한다.
 */
export async function POST() {
  const { service, error } = await requireAdminService();
  if (error) return error;

  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    return NextResponse.json({ success: false, error: '서버에 GEMINI_API_KEY가 없습니다.' }, { status: 500 });
  }

  const since = new Date(Date.now() - 7 * 86_400_000).toISOString();
  const { data, error: dbError } = await service
    .from('articles')
    .select(`${PICK_ARTICLE_COLUMNS}, view_count`)
    .eq('is_domestic', true)
    .gte('pub_date', since)
    .not('source_name', 'in', EXCLUDED_SOURCES_FILTER)
    .not('summary', 'is', null)
    .order('view_count', { ascending: false })
    .limit(200);
  if (dbError) {
    return NextResponse.json({ success: false, error: '후보 글을 불러오지 못했습니다.' }, { status: 500 });
  }

  // GeekNews처럼 남의 요약을 다시 쓴 글은 빼고, 한눈IT 요약이 있는 글만 후보로 둔다.
  const rows = ((data ?? []) as (PickArticle & { view_count: number | null })[]).filter((a) => hasOriginalSummary(a));
  const candidates: DraftCandidate[] = rows.slice(0, CANDIDATE_LIMIT).map((a) => ({
    id: String(a.id),
    title: a.title,
    source_name: a.source_name,
    summary: a.summary ?? '',
    view_count: a.view_count ?? 0,
  }));

  if (candidates.length < 3) {
    return NextResponse.json(
      {
        success: false,
        error: `이번 주 후보 글이 ${candidates.length}개뿐이라 초안을 만들 수 없어요. 직접 골라 주세요.`,
      },
      { status: 400 },
    );
  }

  try {
    const draft = await generatePickDraft(apiKey, candidates);
    if (draft.items.length === 0) {
      return NextResponse.json(
        { success: false, error: 'AI가 초안을 만들지 못했어요. 다시 시도해 주세요.' },
        { status: 502 },
      );
    }
    const byId = new Map(rows.map((a) => [String(a.id), a]));
    return NextResponse.json({
      success: true,
      intro: draft.intro,
      entries: draft.items.map((item) => ({ article: byId.get(item.article_id), comment: item.comment })),
      candidateCount: candidates.length,
    });
  } catch (err) {
    if (err instanceof SummarizerRateLimitError) {
      return NextResponse.json(
        { success: false, error: 'Gemini 사용 한도에 걸렸어요. 잠시 뒤 다시 시도해 주세요.' },
        { status: 429 },
      );
    }
    console.error('[picks] AI 초안 실패:', err);
    return NextResponse.json({ success: false, error: 'AI 초안을 만들지 못했어요.' }, { status: 500 });
  }
}
