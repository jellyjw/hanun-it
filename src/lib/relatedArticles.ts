import type { SupabaseClient } from '@supabase/supabase-js';
import { hasOriginalSummary, type QualityCheckable } from '@/utils/articleQuality';
import { NON_INDEXABLE_SOURCES_FILTER } from '@/lib/indexableArticles';
import { normalizeInsight } from '@/lib/summarizer/insight';

export const RELATED_COUNT = 5;
/** 바로 앞에 올라온 글은 관련도와 상관없이 이만큼 넣는다. */
export const RELATED_PREVIOUS_COUNT = 2;
const CANDIDATE_LIMIT = 30;

export interface RelatedCandidate extends QualityCheckable {
  id: string;
  title: string;
  source_name: string;
  pub_date: string;
  insight?: unknown;
}

export interface RelatedArticle {
  id: string;
  title: string;
  source_name: string;
  pub_date: string;
}

const keywordSet = (insight: unknown) =>
  new Set((normalizeInsight(insight)?.keywords ?? []).map((keyword) => keyword.toLowerCase()));

/**
 * 기사 하단에 보여줄 글을 고른다. older는 이 기사보다 앞서 올라온 글, recent는 사이트 전체의 최신 글(둘 다 최신순).
 *
 * 키워드가 겹치는 글을 먼저, 그다음 같은 출처의 글을 고른다. 여기에 바로 앞 글 2개를 항상 넣어,
 * 검색엔진이 링크만 따라가도 오래된 글까지 차례로 닿을 수 있게 한다.
 */
export function pickRelatedArticles(
  current: { id: string; source_name: string; insight?: unknown },
  older: RelatedCandidate[],
  recent: RelatedCandidate[],
): RelatedArticle[] {
  const usable = (article: RelatedCandidate) => article.id !== current.id && hasOriginalSummary(article);
  const olderUsable = older.filter(usable);
  const pool = [...new Map([...olderUsable, ...recent.filter(usable)].map((a) => [a.id, a])).values()];

  const previous = olderUsable.slice(0, RELATED_PREVIOUS_COUNT);
  const taken = new Set(previous.map((a) => a.id));

  const currentKeywords = keywordSet(current.insight);
  const related = pool
    .filter((a) => !taken.has(a.id))
    .map((article) => {
      const shared = [...keywordSet(article.insight)].filter((keyword) => currentKeywords.has(keyword)).length;
      return { article, score: shared * 2 + (article.source_name === current.source_name ? 1 : 0) };
    })
    // 점수가 같으면 pool 순서(가까운 이전 글 → 최신 글)를 유지한다.
    .sort((a, b) => b.score - a.score)
    .slice(0, RELATED_COUNT - previous.length)
    .map(({ article }) => article);

  return [...related, ...previous].map(({ id, title, source_name, pub_date }) => ({
    id,
    title,
    source_name,
    pub_date,
  }));
}

/** 관련 글을 조회한다. 부가 정보라서 실패해도 기사 화면은 그대로 보여준다. */
export async function fetchRelatedArticles(
  supabase: SupabaseClient,
  current: { id: string; source_name: string; pub_date: string; insight?: unknown },
): Promise<RelatedArticle[]> {
  const base = () =>
    supabase
      .from('articles')
      .select('id, title, description, summary, is_domestic, category, source_name, pub_date, insight')
      .eq('is_domestic', true)
      .not('summary', 'is', null)
      .neq('summary', '')
      .not('source_name', 'in', NON_INDEXABLE_SOURCES_FILTER)
      .neq('id', current.id);

  try {
    const [older, recent] = await Promise.all([
      current.pub_date
        ? base().lte('pub_date', current.pub_date).order('pub_date', { ascending: false }).limit(CANDIDATE_LIMIT)
        : Promise.resolve({ data: [], error: null }),
      base().order('pub_date', { ascending: false }).limit(CANDIDATE_LIMIT),
    ]);
    if (older.error) throw older.error;
    if (recent.error) throw recent.error;
    return pickRelatedArticles(
      current,
      (older.data ?? []) as RelatedCandidate[],
      (recent.data ?? []) as RelatedCandidate[],
    );
  } catch (error) {
    console.error(`관련 글 조회 실패 (${current.id}):`, error);
    return [];
  }
}
