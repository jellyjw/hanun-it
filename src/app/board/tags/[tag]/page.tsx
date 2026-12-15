import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { cache } from 'react';
import { createPublicClient } from '@/utils/supabase/server';
import { Header } from '@/components/header/Header';
import { BoardList } from '@/components/board/BoardList';
import { getPublishedPostsByTag } from '@/lib/posts';

export const revalidate = 3600;

export function generateStaticParams() {
  return [];
}

interface PageProps {
  params: Promise<{ tag: string }>;
}

const getPosts = cache((tag: string) => getPublishedPostsByTag(createPublicClient(), tag));

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const tag = decodeURIComponent((await params).tag);
  return {
    title: `#${tag} 글 모음`,
    description: `한눈IT 게시판의 #${tag} 글 모음`,
    alternates: { canonical: `https://hanun-it.com/board/tags/${encodeURIComponent(tag)}` },
    // 태그 페이지는 글 목록뿐이라 색인하지 않고, 링크만 따라가게 한다.
    robots: { index: false, follow: true },
  };
}

export default async function BlogTagPage({ params }: PageProps) {
  const tag = decodeURIComponent((await params).tag);
  const posts = await getPosts(tag);
  if (posts.length === 0) notFound();

  return (
    <div className="min-h-screen bg-white" style={{ wordBreak: 'keep-all' }}>
      <Header />
      <main className="mx-auto max-w-3xl px-5 py-12 sm:py-16">
        <Link href="/board" className="text-sm font-semibold text-brand-700 hover:text-brand-800">
          게시판
        </Link>
        <h1 className="mt-2 text-3xl font-bold tracking-tight text-gray-900">#{tag}</h1>
        <p className="mt-2 text-gray-500">글 {posts.length}개</p>
        <div className="mt-8">
          <BoardList posts={posts} />
        </div>
      </main>
    </div>
  );
}
