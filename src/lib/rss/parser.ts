import Parser from 'rss-parser';

/**
 * 수집용 RSS 파서. rss-parser 기본 User-Agent("rss-parser")는 Cloudflare나 티스토리 등에서
 * 봇으로 막히는 경우가 있어 사이트 정보를 담은 UA를 보낸다. 응답이 없는 피드가 배치 전체를
 * 붙잡지 않도록 시간 제한도 둔다.
 */
export const RSS_USER_AGENT = 'Mozilla/5.0 (compatible; HanunITBot/1.0; +https://hanun-it.com/about)';

export function createRssParser(timeoutMs = 10_000) {
  return new Parser({
    timeout: timeoutMs,
    headers: {
      'User-Agent': RSS_USER_AGENT,
      Accept: 'application/rss+xml, application/atom+xml, application/xml;q=0.9, text/xml;q=0.8, */*;q=0.5',
    },
    customFields: {
      item: ['content:encoded', 'content', 'media:content', 'media:thumbnail', 'enclosure'],
    },
  });
}

export type FeedHealthStatus = 'ok' | 'stale' | 'empty' | 'error';

export interface FeedHealth {
  name: string;
  url: string;
  isDomestic: boolean;
  status: FeedHealthStatus;
  itemCount: number;
  latestPubDate: string | null;
  error: string | null;
}

/** 마지막 글이 이보다 오래되면 '오래됨'으로 본다. */
export const STALE_AFTER_DAYS = 180;

export function classifyFeed(
  itemDates: (string | undefined)[],
  now = new Date(),
): {
  status: FeedHealthStatus;
  latestPubDate: string | null;
} {
  const times = itemDates.map((d) => (d ? new Date(d).getTime() : NaN)).filter((t) => Number.isFinite(t));
  if (itemDates.length === 0) return { status: 'empty', latestPubDate: null };
  if (times.length === 0) return { status: 'ok', latestPubDate: null };
  const latest = Math.max(...times);
  const ageDays = (now.getTime() - latest) / 86_400_000;
  return { status: ageDays > STALE_AFTER_DAYS ? 'stale' : 'ok', latestPubDate: new Date(latest).toISOString() };
}

/** 피드 하나를 읽어 상태를 돌려준다. 예외를 던지지 않는다. */
export async function checkFeed(
  parser: Parser,
  source: { name: string; url: string; isDomestic: boolean },
): Promise<FeedHealth> {
  try {
    const feed = await parser.parseURL(source.url);
    const items = feed.items ?? [];
    const { status, latestPubDate } = classifyFeed(items.map((item) => item.isoDate || item.pubDate));
    return { ...source, status, itemCount: items.length, latestPubDate, error: null };
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    return { ...source, status: 'error', itemCount: 0, latestPubDate: null, error: message.slice(0, 200) };
  }
}
