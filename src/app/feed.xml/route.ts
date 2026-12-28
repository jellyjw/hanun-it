import { createClient as createSupabaseClient } from '@supabase/supabase-js';
import { buildFeedXml, FEED_LIMIT } from '@/lib/feed';
import { fetchIndexableArticles } from '@/lib/indexableArticles';

// 요청마다 DB를 읽는다. 빌드 때 만든 결과로 고정되지 않게 하고, 캐시는 아래 CDN 헤더가 맡는다.
export const dynamic = 'force-dynamic';

export async function GET() {
  const baseUrl = process.env.NEXT_PUBLIC_SITE_URL?.includes('hanun-it.com')
    ? process.env.NEXT_PUBLIC_SITE_URL
    : 'https://hanun-it.com';

  const supabase = createSupabaseClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
  );

  try {
    // 요약 품질 검사에서 빠지는 글이 있어 넉넉하게 가져온다.
    const articles = await fetchIndexableArticles(supabase, FEED_LIMIT * 2);
    return new Response(buildFeedXml(baseUrl, articles), {
      headers: {
        'Content-Type': 'application/rss+xml; charset=utf-8',
        'Cache-Control': 's-maxage=3600, stale-while-revalidate=7200',
      },
    });
  } catch (error) {
    console.error('RSS 피드 생성 실패:', error);
    // 빈 피드가 캐시되면 구독기·검색엔진이 글이 모두 사라진 것으로 볼 수 있어 오류로 응답한다.
    return new Response('Failed to generate feed', { status: 503, headers: { 'Cache-Control': 'no-store' } });
  }
}
