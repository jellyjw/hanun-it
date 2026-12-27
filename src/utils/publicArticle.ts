import { toSafeArticleHtml } from '@/utils/sanitize';
import { estimateReadingMinutes } from '@/lib/summarizer/insight';
import { hasOriginalSummary, type QualityCheckable } from '@/utils/articleQuality';
import { extractLeadText } from '@/utils/contentPreview';

/**
 * 화면에 내려보내는 본문 HTML의 최대 길이(정제 후 HTML 기준).
 * 상세 화면은 원문 앞부분만 미리 보여 주므로(ContentPreview 1200자) 그보다 조금 넉넉하게만 보낸다.
 */
export const PUBLIC_CONTENT_MAX_HTML = 2000;

/**
 * AI 요약이 있는(광고가 붙는) 글의 원문 맛보기 글자 수. 한눈IT가 쓴 요약(보통 200~300자)보다 짧게 둬서
 * 페이지의 중심이 자체 요약이 되게 한다.
 */
export const SUMMARY_PAGE_PREVIEW_CHARS = 200;

/**
 * 정제된 HTML을 maxLength 안에서 태그가 시작되는 지점에서 자른다.
 * 태그 중간이나 엔티티 중간에서 끊기지 않고, 닫히지 않은 태그는 브라우저가 알아서 닫는다.
 */
export function truncateHtml(html: string, maxLength: number = PUBLIC_CONTENT_MAX_HTML): string {
  if (html.length <= maxLength) return html;
  const cutAt = html.lastIndexOf('<', maxLength);
  return cutAt > 0 ? html.slice(0, cutAt) : html.slice(0, maxLength);
}

/**
 * 마크다운 변환·새니타이즈(정제) 전에 원문에서 읽을 최대 길이(원문 문자 수).
 *
 * 화면으로 보내는 HTML은 PUBLIC_CONTENT_MAX_HTML(2000자)까지만 쓰는데, 예전에는 원문 전체(수만~수십만 자)를
 * marked 변환 + highlight.js + sanitize-html로 처리한 뒤에 잘라 버렸다. 기사 상세 ISR 렌더 CPU의
 * 대부분이 여기서 나왔다. 태그·속성으로 늘어나는 분량을 감안해 출력 상한의 6배만 처리한다.
 */
export const RAW_CONTENT_PROCESS_MAX = PUBLIC_CONTENT_MAX_HTML * 6;

/**
 * 정제할 원문을 처리 상한 안에서 안전하게 자른다.
 * HTML은 태그(`>`) 뒤, 마크다운·텍스트는 줄바꿈 뒤에서 잘라 태그·문법 중간이 끊기지 않게 한다.
 * (정제 후에도 truncateHtml로 한 번 더 잘라 내보내는 길이를 지킨다.)
 */
export function clipRawContent(raw: string, maxLength: number = RAW_CONTENT_PROCESS_MAX): string {
  if (raw.length <= maxLength) return raw;
  const head = raw.slice(0, maxLength);
  const cut = Math.max(head.lastIndexOf('>'), head.lastIndexOf('\n'));
  return cut > maxLength / 2 ? head.slice(0, cut + 1) : head;
}

/**
 * 원문 앞부분만 정제해 화면용 HTML을 만든다.
 * 원문이 긴 <style>·<svg>처럼 정제 때 지워지는 마크업으로 시작하면 앞부분에 본문이 거의 남지 않으므로,
 * 결과가 출력 상한을 못 채운 글만 원문 전체로 다시 정제한다.
 */
function toPreviewHtml(raw: string): string {
  const clipped = clipRawContent(raw);
  const safe = toSafeArticleHtml(clipped);
  const preview = truncateHtml(safe);
  if (clipped.length === raw.length || safe.length >= PUBLIC_CONTENT_MAX_HTML) return preview;

  const fullPreview = truncateHtml(toSafeArticleHtml(raw));
  return fullPreview.length > preview.length ? fullPreview : preview;
}

/**
 * 상세 페이지·상세 API가 브라우저로 보내는 기사 데이터.
 *
 * 예전에는 화면엔 앞부분만 보이는데도 원문 전체 HTML을 React 데이터(RSC payload, API JSON)로 같이 보냈다.
 * 그래서 페이지 소스에는 다른 블로그의 글이 통째로 들어 있었고, 크롤러는 이를 "복사한 콘텐츠"로 본다
 * (애드센스 재심사 "가치가 별로 없는 콘텐츠"). 본문은 미리보기에 쓸 만큼만 잘라 보내고,
 * 원문 길이로 계산하던 '원문 약 N분'은 서버에서 미리 계산해 함께 보낸다.
 */
export function toPublicArticle<T extends { content?: string | null } & QualityCheckable>(
  article: T,
): T & { reading_minutes: number | null; preview_text: string | null } {
  const full = article.content ?? null;
  if (!full) return { ...article, reading_minutes: null, preview_text: null };
  // 화면에 보낼 앞부분만 정제한다(원문 전체를 변환·새니타이즈하지 않음).
  const safe = toPreviewHtml(full);
  // 읽는 시간은 원문 전체 기준이라 그대로 전체로 계산한다.
  const reading_minutes = estimateReadingMinutes(full);
  // AI 요약이 있는 글은 본문 HTML을 보내지 않고, 요약보다 짧은 앞부분 텍스트만 보낸다.
  if (hasOriginalSummary(article)) {
    return {
      ...article,
      content: null,
      preview_text: extractLeadText(safe, SUMMARY_PAGE_PREVIEW_CHARS) || null,
      reading_minutes,
    };
  }
  return { ...article, content: safe, preview_text: null, reading_minutes };
}
