/**
 * 애드센스 "게시자 콘텐츠가 없는 화면" / "가치가 낮은 콘텐츠" 정책 대응용 판별 함수.
 *
 * 한눈IT가 직접 만든 가치(AI 요약)가 있는 기사만 "자체 콘텐츠가 있는 화면"으로 본다.
 * - 국내 아티클은 수집 후 Gemini로 요약을 만든다(= 자체 콘텐츠).
 * - 해외 아티클의 summary, it_news의 summary는 RSS 원문을 그대로 옮긴 값이라 자체 콘텐츠가 아니다.
 * - 요약에 실패한 국내 기사는 summary에 RSS 발췌(description 앞 300자)가 들어간다
 *   (lib/summarizer/pendingSummaries.ts). GeekNews처럼 발췌가 제목뿐인 경우도 있어 AI 요약으로 치지 않는다.
 *
 * 이 함수가 false인 기사는 검색 색인(noindex)과 사이트맵에서 뺀다.
 * (기사 상세에는 이 함수와 상관없이 광고를 싣지 않는다. 2026-12 "복제된 콘텐츠" 반려 이후 광고는 게시판 글에만.)
 */

/**
 * 수집을 중단했고 화면·사이트맵에서도 빼는 출처. 기술 글이 아니라 서비스 홍보글(예: 드라마 추천작) 위주라
 * IT 사이트로서 콘텐츠 품질을 떨어뜨린다. DB에 이미 쌓인 글은 지우지 않고 노출만 막는다.
 */
export const EXCLUDED_SOURCE_NAMES = ['티빙 기술블로그'];

/**
 * 글은 계속 보여주지만 광고·검색 색인·사이트맵에서는 빼는 출처.
 * GeekNews(news.hada.io)는 그 자체가 해외 글을 한국어로 요약해 주는 서비스라, 한눈IT의 AI 요약은
 * "남의 요약을 다시 쓴 글"이 되어 자체 콘텐츠로 볼 수 없다(애드센스 "가치가 낮은 콘텐츠").
 */
export const SECONDHAND_SUMMARY_SOURCE_NAMES = ['GeekNews'];

/** Supabase `.not('source_name', 'in', ...)` 필터에 넣을 값 */
export const EXCLUDED_SOURCES_FILTER = `(${EXCLUDED_SOURCE_NAMES.map((n) => `"${n}"`).join(',')})`;

/** 이보다 짧은 요약은 요약으로 보지 않는다(제목 한 줄짜리 발췌 등). */
export const MIN_SUMMARY_LENGTH = 60;

/** 요약 실패 시 저장되는 발췌와 같은 규칙(pendingSummaries.ts의 fallback) */
const FALLBACK_EXCERPT_LENGTH = 300;

export interface QualityCheckable {
  title?: string | null;
  description?: string | null;
  summary?: string | null;
  is_domestic?: boolean | null;
  category?: string | null;
  source_name?: string | null;
}

const normalize = (text: string | null | undefined) => (text ?? '').replace(/\s+/g, ' ').trim();

export function hasOriginalSummary(article: QualityCheckable | null | undefined): boolean {
  if (!article) return false;
  if (article.category === 'it-news') return false;
  if (!article.is_domestic) return false;
  if (article.source_name && EXCLUDED_SOURCE_NAMES.includes(article.source_name)) return false;
  if (article.source_name && SECONDHAND_SUMMARY_SOURCE_NAMES.includes(article.source_name)) return false;

  const summary = normalize(article.summary);
  if (summary.length < MIN_SUMMARY_LENGTH) return false;
  // 제목을 그대로 되풀이했거나, 요약 실패로 RSS 발췌가 들어간 경우
  if (summary === normalize(article.title)) return false;
  const excerpt = normalize((article.description ?? '').trim().slice(0, FALLBACK_EXCERPT_LENGTH));
  if (excerpt && summary === excerpt) return false;
  return true;
}

/** 목록 카드·메타 설명에 쓰는 원문 발췌의 최대 길이 */
export const MAX_SOURCE_EXCERPT_LENGTH = 100;

/**
 * 목록 카드와 검색 결과 설명(meta description)에 쓰는 한두 줄 설명.
 * 한눈IT가 만든 AI 요약이 있으면 그 요약을 쓰고, 없으면 원문 설명(RSS description)을 짧게 잘라 쓴다.
 * 예전에는 첫 화면 카드마다 원문 발췌를 300자씩 그대로 실어서(화면엔 두 줄만 보여도 HTML엔 전부 있음)
 * 첫 화면 글자의 대부분이 다른 사이트의 문장이었다.
 */
export function publicDescription(article: QualityCheckable | null | undefined): string {
  if (!article) return '';
  if (hasOriginalSummary(article)) return normalize(article.summary);
  const source = normalize(article.description);
  if (!source) return '';
  if (source.length <= MAX_SOURCE_EXCERPT_LENGTH) return source;
  return `${source.slice(0, MAX_SOURCE_EXCERPT_LENGTH).trimEnd()}…`;
}

/**
 * 공개 태그 피드(Medium - Programming 등)에 섞여 들어오는 스팸 글 판별.
 * 2026-12 기준 DB에 쌓인 스팸 487건은 모두 이란 휴대전화 번호(09로 시작)나 페르시아어 홍보 문구였다.
 * Dev.to 제목의 타임스탬프(예: [20260105212831])나 CVE 번호는 0으로 시작하지 않아 걸리지 않는다.
 */
const PHONE_LIKE = /(?:^|[^\d])(0[\d ]{9,}\d)/;
const PERSIAN_SPAM = /شماره\s*خاله|همسریابی/;

export function isSpamArticle(article: { title?: string | null } | null | undefined): boolean {
  const title = normalize(article?.title);
  if (!title) return false;
  if (PERSIAN_SPAM.test(title)) return true;
  const phone = title.match(PHONE_LIKE);
  return !!phone && phone[1].replace(/\D/g, '').length >= 10;
}
