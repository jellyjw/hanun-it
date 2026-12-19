import { toSafeArticleHtml } from '@/utils/sanitize';
import { estimateReadingMinutes } from '@/lib/summarizer/insight';

/**
 * 화면에 내려보내는 본문 HTML의 최대 길이(정제 후 HTML 기준).
 * 상세 화면은 원문 앞부분만 미리 보여 주므로(ContentPreview 1200자) 그보다 조금 넉넉하게만 보낸다.
 */
export const PUBLIC_CONTENT_MAX_HTML = 2000;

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
 * 상세 페이지·상세 API가 브라우저로 보내는 기사 데이터.
 *
 * 예전에는 화면엔 앞부분만 보이는데도 원문 전체 HTML을 React 데이터(RSC payload, API JSON)로 같이 보냈다.
 * 그래서 페이지 소스에는 다른 블로그의 글이 통째로 들어 있었고, 크롤러는 이를 "복사한 콘텐츠"로 본다
 * (애드센스 재심사 "가치가 별로 없는 콘텐츠"). 본문은 미리보기에 쓸 만큼만 잘라 보내고,
 * 원문 길이로 계산하던 '원문 약 N분'은 서버에서 미리 계산해 함께 보낸다.
 */
export function toPublicArticle<T extends { content?: string | null }>(
  article: T,
): T & { reading_minutes: number | null } {
  const full = article.content ?? null;
  if (!full) return { ...article, reading_minutes: null };
  return {
    ...article,
    content: truncateHtml(toSafeArticleHtml(full)),
    reading_minutes: estimateReadingMinutes(full),
  };
}
