import '../post-content.css';
import type { Metadata } from 'next';
import Link from 'next/link';
import { cache } from 'react';
import { notFound } from 'next/navigation';
import { createPublicClient } from '@/utils/supabase/server';
import { Header } from '@/components/header/Header';
import InArticleAd from '@/components/ads/InArticleAd';
import { NewsletterSubscribeCard } from '@/components/sidebar/NewsletterSubscribeCard';
import { CategoryBadge } from '@/components/board/BoardList';
import {
  categoryLabel,
  formatPostDate,
  getPublishedPostBySlug,
  getSeriesPosts,
  isAdEligiblePost,
  isIndexablePost,
  postExcerpt,
  readingMinutes,
} from '@/lib/posts';
import { renderPostMarkdown } from '@/lib/posts/render';

export const revalidate = 3600;

export function generateStaticParams() {
  return [];
}

interface PageProps {
  params: Promise<{ slug: string }>;
}

const getPost = cache((slug: string) => getPublishedPostBySlug(createPublicClient(), slug));

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { slug } = await params;
  const post = await getPost(slug);
  if (!post) return { title: '글을 찾을 수 없습니다', robots: { index: false, follow: false } };

  const url = `https://hanun-it.com/board/${post.slug}`;
  const description = postExcerpt(post, 155);
  const ogImage =
    post.cover_image ??
    `https://hanun-it.com/api/og?title=${encodeURIComponent(post.title)}&source=${encodeURIComponent(post.author_name)}&category=${encodeURIComponent(categoryLabel(post.category))}`;
  return {
    title: post.title,
    description,
    keywords: post.tags,
    alternates: { canonical: url },
    // 너무 짧은 글은 공개는 하되 검색에는 내보내지 않는다(가치 낮은 콘텐츠로 보이지 않도록).
    robots: isIndexablePost(post) ? { index: true, follow: true } : { index: false, follow: true },
    openGraph: {
      title: `${post.title} | 한눈IT`,
      description,
      url,
      siteName: '한눈IT',
      locale: 'ko_KR',
      type: 'article',
      publishedTime: post.published_at ?? undefined,
      modifiedTime: post.updated_at,
      authors: [post.author_name],
      tags: post.tags,
      images: [{ url: ogImage, alt: post.title }],
    },
    twitter: { card: 'summary_large_image', title: post.title, description, images: [ogImage] },
  };
}

export default async function BlogPostPage({ params }: PageProps) {
  const { slug } = await params;
  const post = await getPost(slug);
  if (!post) notFound();

  const html = renderPostMarkdown(post.content);
  const series = post.series ? await getSeriesPosts(createPublicClient(), post.series) : [];
  const seriesIndex = series.findIndex((item) => item.slug === post.slug);
  const url = `https://hanun-it.com/board/${post.slug}`;

  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'BlogPosting',
    headline: post.title,
    description: postExcerpt(post, 155),
    datePublished: post.published_at,
    dateModified: post.updated_at,
    author: { '@type': 'Person', name: post.author_name },
    publisher: { '@type': 'Organization', name: '한눈IT', url: 'https://hanun-it.com' },
    mainEntityOfPage: url,
    keywords: post.tags.join(', '),
    ...(post.cover_image ? { image: post.cover_image } : {}),
  };

  return (
    <div className="min-h-screen bg-white" style={{ wordBreak: 'keep-all' }}>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
      <Header />
      <main className="mx-auto max-w-2xl px-5 py-12 sm:py-16">
        <div className="flex items-center gap-2 text-sm">
          <Link href="/board" className="font-semibold text-gray-500 hover:text-gray-900">
            게시판
          </Link>
          <span className="text-gray-300">/</span>
          <Link href={`/board/category/${post.category}`} aria-label={`${categoryLabel(post.category)} 목록`}>
            <CategoryBadge category={post.category} />
          </Link>
        </div>
        <h1 className="mt-2 text-3xl font-bold leading-tight tracking-tight text-gray-900 sm:text-4xl">{post.title}</h1>
        <p className="mt-4 text-sm text-gray-500">
          {post.author_name} · {formatPostDate(post.published_at)} · {readingMinutes(post.content)}분 읽기
        </p>
        {post.tags.length > 0 && (
          <div className="mt-4 flex flex-wrap gap-2">
            {post.tags.map((tag) => (
              <Link
                key={tag}
                href={`/board/tags/${encodeURIComponent(tag)}`}
                className="rounded-full bg-gray-100 px-3 py-1 text-sm text-gray-600 hover:bg-brand-50 hover:text-brand-700"
              >
                #{tag}
              </Link>
            ))}
          </div>
        )}

        {post.cover_image && (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={post.cover_image} alt="" className="mt-8 w-full rounded-2xl object-cover" />
        )}

        <article className="post-content mt-10" dangerouslySetInnerHTML={{ __html: html }} />

        {isAdEligiblePost(post) && <InArticleAd />}

        {series.length > 1 && (
          <nav aria-label="시리즈 글" className="mt-12 rounded-2xl bg-gray-50 p-6">
            <p className="text-sm font-semibold text-brand-700">시리즈</p>
            <p className="mt-1 text-lg font-bold text-gray-900">
              {post.series}{' '}
              <span className="text-sm font-normal text-gray-400">
                {seriesIndex + 1}/{series.length}
              </span>
            </p>
            <ol className="mt-4 space-y-2 text-[15px]">
              {series.map((item, index) => (
                <li key={item.slug} className="flex gap-2">
                  <span className="w-5 shrink-0 text-gray-400">{index + 1}.</span>
                  {item.slug === post.slug ? (
                    <span className="font-semibold text-gray-900">{item.title}</span>
                  ) : (
                    <Link href={`/board/${item.slug}`} className="text-gray-600 hover:text-brand-700">
                      {item.title}
                    </Link>
                  )}
                </li>
              ))}
            </ol>
          </nav>
        )}

        <div className="mt-16 space-y-4">
          <NewsletterSubscribeCard />
          <div className="flex gap-2 text-sm">
            <Link
              href="/board"
              className="rounded-xl bg-gray-100 px-4 py-2.5 font-semibold text-gray-700 hover:bg-gray-200"
            >
              게시판 목록
            </Link>
            <Link
              href="/articles"
              className="rounded-xl bg-gray-100 px-4 py-2.5 font-semibold text-gray-700 hover:bg-gray-200"
            >
              최신 아티클 둘러보기
            </Link>
          </div>
        </div>
      </main>
    </div>
  );
}
