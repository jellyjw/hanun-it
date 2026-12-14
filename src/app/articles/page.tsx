import type { Metadata } from 'next';
import ArticlesClient from './ArticlesClient';
import { createPublicClient } from '@/utils/supabase/server';
import { EXCLUDED_SOURCES_FILTER } from '@/utils/articleQuality';
import type { ArticlesResponse } from '@/types/articles';
import { ARTICLE_LIST_SELECT, INITIAL_LIST_LIMIT } from './listQuery';

// 첫 화면(국내·최신순 1페이지) 목록을 서버에서 미리 그려 둔다. 1시간마다 다시 만든다(ISR).
// 검색엔진·애드센스 크롤러도 사람과 같은 목록을 첫 HTML에서 본다.
export const revalidate = 3600;

async function getInitialArticles(): Promise<ArticlesResponse | null> {
  try {
    const supabase = createPublicClient();
    const { data, error, count } = await supabase
      .from('articles')
      .select(ARTICLE_LIST_SELECT, { count: 'exact' })
      .not('source_name', 'in', EXCLUDED_SOURCES_FILTER)
      .eq('is_domestic', true)
      .order('pub_date', { ascending: false })
      .range(0, INITIAL_LIST_LIMIT - 1);
    if (error || !data) return null;
    const total = count ?? data.length;
    const totalPages = Math.ceil(total / INITIAL_LIST_LIMIT);
    return {
      success: true,
      articles: data as unknown as ArticlesResponse['articles'],
      pagination: { page: 1, limit: INITIAL_LIST_LIMIT, total, totalPages, hasNext: totalPages > 1, hasPrev: false },
    };
  } catch (error) {
    console.error('초기 아티클 목록 조회 실패:', error);
    return null;
  }
}

// 목록 페이지는 클라이언트에서 상호작용/데이터 패칭을 처리하지만,
// 서버 컴포넌트 래퍼에서 페이지 단위 메타데이터를 제공해 SEO를 개선한다.
export const metadata: Metadata = {
  // 루트 레이아웃의 title.template('%s | 한눈IT')이 접미사를 붙이므로 여기서는 제목 본문만 지정한다.
  title: '한눈에 모아보는 IT 뉴스',
  description: '국내외 최신 IT 기술 아티클과 뉴스, 인기 영상을 한눈에 모아보세요.',
  keywords: ['IT뉴스', '기술블로그', '개발자뉴스', 'IT아티클', '한눈IT'],
  alternates: {
    canonical: 'https://hanun-it.com/articles',
  },
  openGraph: {
    title: '한눈에 모아보는 IT 뉴스 | 한눈IT',
    description: '국내외 최신 IT 기술 아티클과 뉴스, 인기 영상을 한눈에 모아보세요.',
    url: 'https://hanun-it.com/articles',
    siteName: '한눈IT',
    locale: 'ko_KR',
    type: 'website',
  },
};

export default async function ArticlesPage() {
  const initialData = await getInitialArticles();
  return <ArticlesClient initialData={initialData} />;
}
