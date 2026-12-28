import type { Metadata } from 'next';
import ArticlesClient from './ArticlesClient';
import WebSiteJsonLd from '@/components/seo/WebSiteJsonLd';
import { createPublicClient } from '@/utils/supabase/server';
import type { ArticlesResponse } from '@/types/articles';
import { INITIAL_LIST_LIMIT } from './listQuery';
import { fetchMixedDomesticLatest } from './mixedList';

// 첫 화면(국내·최신순 1페이지) 목록을 서버에서 미리 그려 둔다. 1시간마다 다시 만든다(ISR).
// 검색엔진·애드센스 크롤러도 사람과 같은 목록을 첫 HTML에서 본다.
export const revalidate = 3600;

async function getInitialArticles(): Promise<ArticlesResponse | null> {
  try {
    // GeekNews가 첫 화면을 덮지 않게 페이지마다 일정 개수만 섞는다(mixedList.ts).
    const { articles, total } = await fetchMixedDomesticLatest(createPublicClient(), 1, INITIAL_LIST_LIMIT);
    const data = articles;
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
const PAGE_TITLE = 'IT 뉴스·개발 블로그 모아보기';
const PAGE_DESCRIPTION =
  '우아한형제들, 토스, 당근, 네이버 D2, 라인 등 국내 기업 기술 블로그 새 글과 IT 뉴스를 매일 모아 핵심만 요약해 드려요.';
const OG_IMAGE = {
  url: `https://hanun-it.com/api/og?title=${encodeURIComponent(PAGE_TITLE)}`,
  width: 1200,
  height: 630,
  alt: `${PAGE_TITLE} | 한눈IT`,
};

export const metadata: Metadata = {
  // 루트 레이아웃의 title.template('%s | 한눈IT')이 접미사를 붙이므로 여기서는 제목 본문만 지정한다.
  title: PAGE_TITLE,
  description: PAGE_DESCRIPTION,
  keywords: ['IT뉴스', '기술블로그', '개발자뉴스', 'IT아티클', '한눈IT'],
  alternates: {
    canonical: 'https://hanun-it.com/articles',
    // alternates는 루트 레이아웃 값과 합쳐지지 않고 통째로 바뀌므로 RSS 주소도 다시 적는다.
    types: { 'application/rss+xml': '/feed.xml' },
  },
  openGraph: {
    title: `${PAGE_TITLE} | 한눈IT`,
    description: PAGE_DESCRIPTION,
    url: 'https://hanun-it.com/articles',
    siteName: '한눈IT',
    locale: 'ko_KR',
    type: 'website',
    images: [OG_IMAGE],
  },
  twitter: {
    card: 'summary_large_image',
    title: `${PAGE_TITLE} | 한눈IT`,
    description: PAGE_DESCRIPTION,
    images: [OG_IMAGE.url],
  },
};

export default async function ArticlesPage() {
  const initialData = await getInitialArticles();
  return (
    <>
      <WebSiteJsonLd />
      <ArticlesClient initialData={initialData} />
    </>
  );
}
