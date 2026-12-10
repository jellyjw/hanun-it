/**
 * 애드센스 "게시자 콘텐츠가 없는 화면" / "가치가 낮은 콘텐츠" 정책 대응용 판별 함수.
 *
 * 한눈IT가 직접 만든 가치(AI 요약)가 있는 기사만 "자체 콘텐츠가 있는 화면"으로 본다.
 * - 국내 아티클은 수집 후 Gemini로 요약을 만든다(= 자체 콘텐츠).
 * - 해외 아티클의 summary, it_news의 summary는 RSS 원문을 그대로 옮긴 값이라 자체 콘텐츠가 아니다.
 *
 * 이 함수가 false인 기사는 광고를 싣지 않고, 검색 색인(noindex)과 사이트맵에서도 뺀다.
 */
/**
 * 수집을 중단했고 화면·사이트맵에서도 빼는 출처. 기술 글이 아니라 서비스 홍보글(예: 드라마 추천작) 위주라
 * IT 사이트로서 콘텐츠 품질을 떨어뜨린다. DB에 이미 쌓인 글은 지우지 않고 노출만 막는다.
 */
export const EXCLUDED_SOURCE_NAMES = ['티빙 기술블로그'];

/** Supabase `.not('source_name', 'in', ...)` 필터에 넣을 값 */
export const EXCLUDED_SOURCES_FILTER = `(${EXCLUDED_SOURCE_NAMES.map((n) => `"${n}"`).join(',')})`;

export interface QualityCheckable {
  summary?: string | null;
  is_domestic?: boolean | null;
  category?: string | null;
  source_name?: string | null;
}

export function hasOriginalSummary(article: QualityCheckable | null | undefined): boolean {
  if (!article) return false;
  if (article.category === 'it-news') return false;
  if (!article.is_domestic) return false;
  if (article.source_name && EXCLUDED_SOURCE_NAMES.includes(article.source_name)) return false;
  return typeof article.summary === 'string' && article.summary.trim().length > 0;
}
