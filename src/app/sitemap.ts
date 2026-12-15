import { MetadataRoute } from 'next';
import { createClient as createSupabaseClient } from '@supabase/supabase-js';
import { EXCLUDED_SOURCES_FILTER, hasOriginalSummary } from '@/utils/articleQuality';
import { getPublishedPosts, isIndexablePost } from '@/lib/posts';

// 사이트맵은 하루에 한 번만 다시 만든다(요청마다 DB를 읽지 않도록 ISR).
export const revalidate = 86400;

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const baseUrl =
    process.env.NEXT_PUBLIC_SITE_URL && process.env.NEXT_PUBLIC_SITE_URL.includes('hanun-it.com')
      ? process.env.NEXT_PUBLIC_SITE_URL
      : 'https://hanun-it.com';

  const now = new Date().toISOString();
  const staticPages: MetadataRoute.Sitemap = [
    { url: `${baseUrl}/articles`, lastModified: now, changeFrequency: 'daily', priority: 1 },
    { url: `${baseUrl}/about`, lastModified: now, changeFrequency: 'monthly', priority: 0.5 },
    { url: `${baseUrl}/contact`, lastModified: now, changeFrequency: 'yearly', priority: 0.3 },
    { url: `${baseUrl}/privacy`, lastModified: now, changeFrequency: 'yearly', priority: 0.3 },
    { url: `${baseUrl}/terms`, lastModified: now, changeFrequency: 'yearly', priority: 0.3 },
  ];

  try {
    const supabase = createSupabaseClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    );

    // 한눈IT가 AI 요약을 만든 국내 아티클만 넣는다. 요약 없는 기사·IT 뉴스(원문 복사)는
    // 상세 페이지가 noindex이므로 사이트맵에도 넣지 않는다. (utils/articleQuality.ts와 같은 기준)
    const { data } = await supabase
      .from('articles')
      .select('id, title, description, summary, is_domestic, category, source_name, updated_at, pub_date')
      .eq('is_domestic', true)
      .not('summary', 'is', null)
      .neq('summary', '')
      .not('source_name', 'in', EXCLUDED_SOURCES_FILTER)
      .order('pub_date', { ascending: false })
      .limit(5000);

    const articlePages: MetadataRoute.Sitemap =
      data
        ?.filter((article) => hasOriginalSummary(article))
        .map((article) => ({
          url: `${baseUrl}/articles/${article.id}`,
          lastModified: article.updated_at || article.pub_date,
          changeFrequency: 'weekly',
          priority: 0.7,
        })) || [];

    // 운영자가 직접 쓴 게시판 글(자체 콘텐츠). 너무 짧은 글은 noindex라 넣지 않는다.
    const posts = (await getPublishedPosts(supabase, 1000)).filter(isIndexablePost);
    const boardPages: MetadataRoute.Sitemap = posts.length
      ? [
          { url: `${baseUrl}/board`, lastModified: posts[0].updated_at, changeFrequency: 'weekly', priority: 0.9 },
          ...posts.map((post) => ({
            url: `${baseUrl}/board/${post.slug}`,
            lastModified: post.updated_at,
            changeFrequency: 'monthly' as const,
            priority: 0.8,
          })),
        ]
      : [];

    return [...staticPages, ...boardPages, ...articlePages];
  } catch (error) {
    console.error('Error generating sitemap:', error);
    return staticPages;
  }
}
