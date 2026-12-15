import { NextResponse } from 'next/server';
import { createClient } from '@/utils/supabase/server';
import { checkIsAdmin } from '@/lib/admin';
import { RSS_SOURCES } from '@/utils/constants';
import { checkFeed, createRssParser, type FeedHealth } from '@/lib/rss/parser';

// 피드 수십 개를 실제로 읽으므로 캐시하지 않고, 관리자가 버튼을 눌렀을 때만 실행한다.
export const dynamic = 'force-dynamic';
export const maxDuration = 60;

const CONCURRENCY = 8;

/** 실제 수집에 쓰는 RSS_SOURCES 피드를 하나씩 읽어 살아 있는지, 마지막 글이 언제인지 알려준다. */
export async function GET() {
  const supabase = await createClient();
  if (!(await checkIsAdmin(supabase))) {
    return NextResponse.json({ success: false, error: '권한이 없습니다.' }, { status: 403 });
  }

  const parser = createRssParser(8_000);
  const seen = new Set<string>();
  const queue = RSS_SOURCES.filter((s) => (seen.has(s.url) ? false : (seen.add(s.url), true)));
  const results: FeedHealth[] = [];

  async function worker() {
    while (queue.length) {
      const source = queue.shift()!;
      results.push(await checkFeed(parser, source));
    }
  }
  await Promise.all(Array.from({ length: CONCURRENCY }, worker));

  const order = { error: 0, empty: 1, stale: 2, ok: 3 } as const;
  results.sort((a, b) => order[a.status] - order[b.status] || a.name.localeCompare(b.name, 'ko'));

  return NextResponse.json({ success: true, checkedAt: new Date().toISOString(), results });
}
