import { publicDescription } from '@/utils/articleQuality';
import type { IndexableArticle } from '@/lib/indexableArticles';

export const FEED_LIMIT = 50;

const escapeXml = (str: string) =>
  str
    // XML 1.0에 넣을 수 없는 제어 문자가 섞이면 피드 전체를 읽지 못한다.
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');

/** 검색에 노출하는 기사로 RSS를 만든다. 설명은 원문 발췌가 아니라 한눈IT 요약을 쓴다. */
export function buildFeedXml(baseUrl: string, articles: IndexableArticle[], now: Date = new Date()): string {
  const itemsXml = articles
    .slice(0, FEED_LIMIT)
    .map(
      (item) => `    <item>
      <title>${escapeXml(item.title)}</title>
      <link>${baseUrl}/articles/${item.id}</link>
      <description>${escapeXml(publicDescription(item) || item.title)}</description>
      <pubDate>${new Date(item.pub_date).toUTCString()}</pubDate>
      <guid isPermaLink="true">${baseUrl}/articles/${item.id}</guid>
      <source url="${baseUrl}">${escapeXml(item.source_name)}</source>
    </item>`,
    )
    .join('\n');

  return `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">
  <channel>
    <title>한눈IT - 국내, 해외의 IT 최신 아티클을 한눈에</title>
    <link>${baseUrl}</link>
    <description>국내 기업 기술 블로그의 새 글을 한눈IT 요약과 함께 전해 드려요.</description>
    <language>ko</language>
    <lastBuildDate>${now.toUTCString()}</lastBuildDate>
    <atom:link href="${baseUrl}/feed.xml" rel="self" type="application/rss+xml"/>
${itemsXml}
  </channel>
</rss>`;
}
