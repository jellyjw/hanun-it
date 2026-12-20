import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { createPublicClient } from '@/utils/supabase/server';
import { Header } from '@/components/header/Header';
import { BoardList, BoardTabs } from '@/components/board/BoardList';
import { categoryLabel, getPublishedPosts, isPostCategory, POST_CATEGORIES } from '@/lib/posts';

export const revalidate = 3600;
export const dynamicParams = false;

export function generateStaticParams() {
  return POST_CATEGORIES.map((c) => ({ category: c.value }));
}

interface PageProps {
  params: Promise<{ category: string }>;
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { category } = await params;
  const label = categoryLabel(category);
  return {
    title: `${label} | 게시판`,
    description: `한눈IT 게시판의 ${label} 글 모음`,
    alternates: { canonical: `https://hanun-it.com/board/category/${category}` },
    // 분류 페이지는 목록뿐이라 색인하지 않고 링크만 따라가게 한다.
    robots: { index: false, follow: true },
  };
}

export default async function BoardCategoryPage({ params }: PageProps) {
  const { category } = await params;
  if (!isPostCategory(category)) notFound();
  const all = await getPublishedPosts(createPublicClient(), 200);
  const posts = all.filter((p) => p.category === category);
  // 공개된 글이 없는 분류는 빈 화면 대신 404로 둔다(탭·메뉴에서도 숨김).
  if (posts.length === 0) notFound();

  return (
    <div className="min-h-screen bg-white" style={{ wordBreak: 'keep-all' }}>
      <Header />
      <main className="mx-auto max-w-3xl px-5 py-12 sm:py-16">
        <h1 className="text-3xl font-bold tracking-tight text-gray-900 sm:text-4xl">게시판</h1>
        <div className="mt-10">
          <BoardTabs active={category} available={[...new Set(all.map((p) => p.category))]} />
          <BoardList posts={posts} />
        </div>
      </main>
    </div>
  );
}
