import type { Metadata } from 'next';
import Link from 'next/link';
import { cache } from 'react';
import { notFound } from 'next/navigation';
import { ExternalLink } from 'lucide-react';
import { createPublicClient } from '@/utils/supabase/server';
import { Header } from '@/components/header/Header';
import { NewsletterSubscribeCard } from '@/components/sidebar/NewsletterSubscribeCard';
import { getPublishedPickBySlug, pickExcerpt } from '@/lib/picks';
import { hasOriginalSummary } from '@/utils/articleQuality';

export const revalidate = 3600;

export function generateStaticParams() {
  return [];
}

interface PageProps {
  params: Promise<{ slug: string }>;
}

const getPick = cache((slug: string) => getPublishedPickBySlug(createPublicClient(), slug));

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { slug } = await params;
  const pick = await getPick(slug);
  if (!pick) return { title: '한눈 픽을 찾을 수 없습니다', robots: { index: false, follow: false } };

  const url = `https://hanun-it.com/picks/${pick.slug}`;
  const description = pickExcerpt(pick, 155);
  const ogImage = `https://hanun-it.com/api/og?title=${encodeURIComponent(pick.title)}&source=${encodeURIComponent('한눈IT 에디터')}&category=${encodeURIComponent('한눈 픽')}`;
  return {
    title: pick.title,
    description,
    alternates: { canonical: url },
    openGraph: {
      title: `${pick.title} | 한눈IT`,
      description,
      url,
      siteName: '한눈IT',
      locale: 'ko_KR',
      type: 'article',
      publishedTime: pick.published_at ?? undefined,
      modifiedTime: pick.updated_at,
      images: [{ url: ogImage, width: 1200, height: 630, alt: pick.title }],
    },
    twitter: { card: 'summary_large_image', title: pick.title, description, images: [ogImage] },
  };
}

export default async function PickPage({ params }: PageProps) {
  const { slug } = await params;
  const pick = await getPick(slug);
  if (!pick) notFound();

  const publishedAt = pick.published_at
    ? new Date(pick.published_at).toLocaleDateString('ko-KR', { year: 'numeric', month: 'long', day: 'numeric' })
    : '';

  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'Article',
    headline: pick.title,
    description: pickExcerpt(pick, 155),
    datePublished: pick.published_at,
    dateModified: pick.updated_at,
    author: { '@type': 'Organization', name: '한눈IT' },
    publisher: { '@type': 'Organization', name: '한눈IT', url: 'https://hanun-it.com' },
    mainEntityOfPage: `https://hanun-it.com/picks/${pick.slug}`,
  };

  return (
    <div className="min-h-screen bg-white" style={{ wordBreak: 'keep-all' }}>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
      <Header />
      <main className="mx-auto max-w-2xl px-5 py-12 sm:py-16">
        <Link href="/picks" className="text-sm font-semibold text-blue-500 hover:text-blue-600">
          이번 주 한눈 픽
        </Link>
        <h1 className="mt-2 text-3xl font-bold leading-tight tracking-tight text-gray-900 sm:text-4xl">{pick.title}</h1>
        <p className="mt-3 text-sm text-gray-400">
          {publishedAt} · 한눈IT 에디터 · 글 {pick.entries.length}개
        </p>

        {pick.intro && <p className="mt-8 whitespace-pre-line text-lg leading-relaxed text-gray-700">{pick.intro}</p>}

        <ol className="mt-12 space-y-12">
          {pick.entries.map(({ article, comment }, index) => (
            <li key={article.id} className="border-t border-gray-100 pt-10">
              <p className="text-sm font-bold text-blue-500">{String(index + 1).padStart(2, '0')}</p>
              <p className="mt-2 text-sm text-gray-400">{article.source_name}</p>
              <h2 className="mt-1 text-xl font-bold leading-snug text-gray-900 sm:text-2xl">
                <Link href={`/articles/${article.id}`} className="hover:text-blue-500">
                  {article.title}
                </Link>
              </h2>
              {comment && (
                <p className="mt-4 whitespace-pre-line text-[17px] leading-relaxed text-gray-800">{comment}</p>
              )}
              {hasOriginalSummary(article) && article.summary && (
                <div className="mt-5 rounded-2xl bg-gray-50 p-5">
                  <p className="text-xs font-semibold text-gray-500">한눈IT AI 요약</p>
                  <p className="mt-2 line-clamp-4 text-sm leading-relaxed text-gray-600">{article.summary}</p>
                </div>
              )}
              <div className="mt-5 flex flex-wrap gap-2 text-sm">
                <Link
                  href={`/articles/${article.id}`}
                  className="rounded-xl bg-blue-50 px-4 py-2.5 font-semibold text-blue-600 hover:bg-blue-100"
                >
                  한눈 해설 보기
                </Link>
                <a
                  href={article.link}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 rounded-xl bg-gray-100 px-4 py-2.5 font-semibold text-gray-700 hover:bg-gray-200"
                >
                  원문 읽기 <ExternalLink className="h-3.5 w-3.5" />
                </a>
              </div>
            </li>
          ))}
        </ol>

        <div className="mt-16 space-y-4">
          <NewsletterSubscribeCard />
          <div className="flex gap-2 text-sm">
            <Link
              href="/picks"
              className="rounded-xl bg-gray-100 px-4 py-2.5 font-semibold text-gray-700 hover:bg-gray-200"
            >
              지난 픽 보기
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
