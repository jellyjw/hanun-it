import type { Metadata } from 'next';
import Link from 'next/link';
import { createPublicClient } from '@/utils/supabase/server';
import { Header } from '@/components/header/Header';
import { PostList } from '@/components/blog/PostList';
import { getPublishedPosts, isIndexablePost } from '@/lib/posts';

// 공개 데이터만 읽으므로 ISR. 관리자가 글을 공개·수정하면 API에서 바로 무효화한다.
export const revalidate = 3600;

const PAGE_URL = 'https://hanun-it.com/blog';
const DESCRIPTION = '한눈IT 에디터가 직접 쓰는 개발 이야기와 IT 트렌드에 대한 생각을 모았어요.';

export async function generateMetadata(): Promise<Metadata> {
  const posts = await getPublishedPosts(createPublicClient(), 20);
  const hasContent = posts.some(isIndexablePost);
  return {
    title: '한눈IT 블로그',
    description: DESCRIPTION,
    alternates: { canonical: PAGE_URL },
    // 아직 제대로 된 글이 없으면 빈 화면이라 색인하지 않는다.
    robots: hasContent ? { index: true, follow: true } : { index: false, follow: true },
    openGraph: {
      title: '한눈IT 블로그',
      description: DESCRIPTION,
      url: PAGE_URL,
      siteName: '한눈IT',
      locale: 'ko_KR',
      type: 'website',
    },
  };
}

export default async function BlogPage() {
  const posts = await getPublishedPosts(createPublicClient());

  return (
    <div className="min-h-screen bg-white" style={{ wordBreak: 'keep-all' }}>
      <Header />
      <main className="mx-auto max-w-3xl px-5 py-12 sm:py-16">
        <p className="text-sm font-semibold text-blue-500">블로그</p>
        <h1 className="mt-2 text-3xl font-bold tracking-tight text-gray-900 sm:text-4xl">한눈IT 블로그</h1>
        <p className="mt-4 text-lg leading-relaxed text-gray-600">{DESCRIPTION}</p>

        {posts.length === 0 ? (
          <div className="mt-12 rounded-2xl bg-gray-50 p-8 text-center">
            <p className="font-semibold text-gray-900">첫 글을 준비하고 있어요</p>
            <p className="mt-2 text-sm text-gray-500">그동안 최신 기술 아티클을 둘러보세요.</p>
            <Link
              href="/articles"
              className="mt-5 inline-block rounded-xl bg-blue-500 px-5 py-3 text-sm font-semibold text-white hover:bg-blue-600"
            >
              아티클 보러 가기
            </Link>
          </div>
        ) : (
          <div className="mt-10">
            <PostList posts={posts} />
          </div>
        )}
      </main>
    </div>
  );
}
