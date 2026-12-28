import type { SupabaseClient } from '@supabase/supabase-js';
import { EXCLUDED_SOURCE_NAMES, SECONDHAND_SUMMARY_SOURCE_NAMES, hasOriginalSummary } from '@/utils/articleQuality';

/** 검색 색인에서 빼는 출처. Supabase `.not('source_name', 'in', ...)` 필터에 넣는다. */
export const NON_INDEXABLE_SOURCES_FILTER = `(${[...EXCLUDED_SOURCE_NAMES, ...SECONDHAND_SUMMARY_SOURCE_NAMES]
  .map((n) => `"${n}"`)
  .join(',')})`;

const INDEXABLE_COLUMNS =
  'id, title, description, summary, is_domestic, category, source_name, updated_at, pub_date' as const;

export interface IndexableArticle {
  id: string;
  title: string;
  description: string | null;
  summary: string | null;
  is_domestic: boolean;
  category: string;
  source_name: string;
  updated_at: string | null;
  pub_date: string;
}

/**
 * 검색에 노출하는(= 상세 페이지가 noindex가 아닌) 기사를 최신순으로 가져온다. 사이트맵과 RSS가 같이 쓴다.
 * 하루 수십 건씩 쌓이는 GeekNews를 DB에서 먼저 빼야 조회 개수 상한이 noindex 글로 채워지지 않는다.
 * 요약 품질(발췌 여부 등)은 SQL로 가릴 수 없어 hasOriginalSummary로 한 번 더 거른다.
 */
export async function fetchIndexableArticles(supabase: SupabaseClient, limit: number): Promise<IndexableArticle[]> {
  const { data, error } = await supabase
    .from('articles')
    .select(INDEXABLE_COLUMNS)
    .eq('is_domestic', true)
    .not('summary', 'is', null)
    .neq('summary', '')
    .not('source_name', 'in', NON_INDEXABLE_SOURCES_FILTER)
    .order('pub_date', { ascending: false })
    .limit(limit);
  if (error) throw error;
  return ((data ?? []) as IndexableArticle[]).filter((article) => hasOriginalSummary(article));
}
