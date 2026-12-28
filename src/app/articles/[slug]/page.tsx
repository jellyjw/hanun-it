import type { Metadata } from 'next';
import { cache } from 'react';
import { notFound, permanentRedirect } from 'next/navigation';
import { createPublicClient } from '@/utils/supabase/server';
import ArticleDetailClient from './ArticleDetailClient';
import ArticleJsonLd from '@/components/seo/ArticleJsonLd';
import RelatedArticles from '@/components/articles/RelatedArticles';
import { fetchRelatedArticles } from '@/lib/relatedArticles';
import { toPublicArticle } from '@/utils/publicArticle';
import { findLookupFailure } from '@/utils/articleLookup';
import { hasOriginalSummary, publicDescription } from '@/utils/articleQuality';
import { normalizeInsight } from '@/lib/summarizer/insight';
import { getArticleUrl } from '@/utils/url';
import { ARTICLE_CATEGORIES, CATEGORY_INFO, type CategoryType } from '@/utils/constants';
import type { Article } from '@/types/articles';

interface PageProps {
  params: Promise<{ slug: string }>;
}

// 기사 상세는 로그인과 무관한 공개 데이터라 요청마다 서버 렌더하지 않고 ISR로 캐시한다.
// 빌드 때는 미리 만들지 않고(빈 목록), 처음 요청될 때 만든 결과를 7일 동안 재사용한다.
// 기사 본문·요약은 수집 후 거의 바뀌지 않고, 크롤러가 수천 개 기사를 훑을 때마다 다시 렌더하지 않도록 길게 잡는다.
// (관리자가 요약/본문을 갱신하면 해당 API에서 revalidatePath로 즉시 무효화한다.)
export const revalidate = 604800;

export function generateStaticParams() {
  return [];
}

// Check if slug is a valid category
function isCategory(slug: string): slug is CategoryType {
  return Object.values(ARTICLE_CATEGORIES).includes(slug as CategoryType);
}

// 상세 페이지·메타데이터·OG·JSON-LD가 실제로 쓰는 컬럼만 읽는다.
// select('*')는 화면에 쓰지 않는 origincontent·source_url·created_at 컬럼까지 매 요청 통째로 내려받았다.
// articles의 insight(jsonb)는 it_news 테이블에 없는 컬럼이라 테이블별 목록을 따로 둔다.
const ARTICLE_DETAIL_COLUMNS =
  'id, title, description, summary, content, link, pub_date, source_name, category, is_domestic, thumbnail, view_count, like_count, insight, updated_at';
const IT_NEWS_DETAIL_COLUMNS =
  'id, title, description, summary, content, link, pub_date, source_name, category, thumbnail, view_count, like_count, updated_at';

// React.cache()로 같은 요청 내 중복 호출 방지 (generateMetadata + page)
// 상세 화면·메타데이터에서 함께 쓰는 updated_at은 Article 타입에 없어 별도로 붙인다.
type ArticleDetail = Article & { updated_at?: string };

const getArticle = cache(async function getArticle(id: string): Promise<ArticleDetail | null> {
  const supabase = createPublicClient();

  // 두 테이블 병렬 조회
  const [articleResult, newsResult] = await Promise.allSettled([
    supabase.from('articles').select(ARTICLE_DETAIL_COLUMNS).eq('id', id).single(),
    supabase.from('it_news').select(IT_NEWS_DETAIL_COLUMNS).eq('id', id).single(),
  ]);

  if (articleResult.status === 'fulfilled' && articleResult.value.data) {
    return articleResult.value.data as unknown as ArticleDetail;
  }

  if (newsResult.status === 'fulfilled' && newsResult.value.data) {
    return {
      ...(newsResult.value.data as unknown as ArticleDetail),
      is_domestic: true,
      category: 'it-news' as unknown as CategoryType,
    };
  }

  // DB 장애를 "없는 기사"로 처리하면 404가 ISR에 7일 동안 캐시된다. 오류를 던지면 결과가 캐시되지 않고,
  // 이미 캐시된 페이지가 있으면 그 페이지가 계속 나간다.
  const failure = findLookupFailure([articleResult, newsResult]);
  if (failure) {
    throw new Error(`기사 조회 실패 (${id}): ${failure}`);
  }

  return null;
});

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { slug } = await params;

  // If slug is a category, return category metadata
  if (isCategory(slug)) {
    const categoryInfo = CATEGORY_INFO[slug];
    return {
      title: `${categoryInfo.label} - ${categoryInfo.description}`,
      description: `${categoryInfo.description}을 한눈에 모아보세요`,
      keywords: ['IT뉴스', '기술뉴스', '개발자뉴스', categoryInfo.label, slug],
      openGraph: {
        title: `${categoryInfo.label} | 한눈IT`,
        description: categoryInfo.description,
        url: `https://hanun-it.com/articles/${slug}`,
        siteName: '한눈IT',
        locale: 'ko_KR',
        type: 'website',
      },
    };
  }

  // Otherwise, it's an article ID
  const article = await getArticle(slug);

  if (!article) {
    return {
      title: '아티클을 찾을 수 없습니다',
      robots: { index: false, follow: false },
    };
  }

  // <title>은 루트 레이아웃 template('%s | 한눈IT')이 접미사를 붙인다. OG·트위터 제목에만 직접 붙인다.
  const title = `${article.title} | 한눈IT`;
  const description = publicDescription(article) || article.title;
  const ogImageUrl = `https://hanun-it.com/api/og?title=${encodeURIComponent(article.title)}&source=${encodeURIComponent(article.source_name)}&category=${encodeURIComponent(article.category)}`;
  const articleUrl = getArticleUrl(slug);

  return {
    title: article.title,
    description,
    keywords: [
      'IT뉴스',
      '기술뉴스',
      '개발자뉴스',
      article.source_name,
      article.category,
      ...(article.is_domestic ? ['국내', '한국'] : ['해외', '글로벌']),
      ...(normalizeInsight(article.insight)?.keywords ?? []),
    ],
    authors: [{ name: article.source_name }],
    publisher: '한눈IT',
    openGraph: {
      title,
      description,
      url: articleUrl,
      siteName: '한눈IT',
      locale: 'ko_KR',
      type: 'article',
      publishedTime: article.pub_date,
      modifiedTime: article.updated_at,
      authors: [article.source_name],
      images: [
        {
          url: ogImageUrl,
          width: 1200,
          height: 630,
          alt: article.title,
        },
      ],
    },
    twitter: {
      card: 'summary_large_image',
      title,
      description,
      images: [ogImageUrl],
    },
    alternates: {
      canonical: articleUrl,
    },
    // 한눈IT가 만든 AI 요약이 없는 기사는 원문 일부를 옮긴 것뿐이라 검색 색인에서 뺀다.
    // (중복·저가치 콘텐츠가 대량으로 색인되면 애드센스 심사에서 "가치가 낮은 콘텐츠"로 거절된다.)
    robots: hasOriginalSummary(article) ? { index: true, follow: true } : { index: false, follow: true },
    other: {
      'article:author': article.source_name,
      'article:published_time': article.pub_date,
      'article:modified_time': article.updated_at ?? article.pub_date,
      'article:section': article.category,
    },
  };
}

export default async function ArticlePage({ params }: PageProps) {
  const { slug } = await params;

  // 카테고리 slug는 서버에서 바로 목록으로 보낸다. 예전에는 "이동 중..." 화면을 그린 뒤 클라이언트에서
  // 이동했는데, 애드센스는 이런 이동용 화면을 "게시자 콘텐츠가 없는 화면"으로 본다.
  if (isCategory(slug)) {
    permanentRedirect(`/articles?category=${slug}`);
  }

  // Otherwise, render article detail page
  const article = await getArticle(slug);

  if (!article) {
    notFound();
  }

  // 본문은 서버에서 한 번만 정제하고, 미리보기에 쓸 앞부분만 클라이언트로 보낸다(원문 전체를 페이지 소스에 싣지 않음).
  const displayArticle = toPublicArticle(article);
  const relatedArticles = await fetchRelatedArticles(createPublicClient(), article);

  return (
    <>
      <ArticleJsonLd article={article} articleId={slug} />
      <ArticleDetailClient
        articleId={slug}
        initialArticle={displayArticle}
        relatedArticles={<RelatedArticles articles={relatedArticles} />}
      />
    </>
  );
}
