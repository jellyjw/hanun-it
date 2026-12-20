import type { Metadata } from 'next';
import { createPublicClient } from '@/utils/supabase/server';
import { Header } from '@/components/header/Header';
import { BoardList, BoardTabs } from '@/components/board/BoardList';
import { getPublishedPosts, isIndexablePost } from '@/lib/posts';

// 공개 데이터만 읽으므로 ISR. 관리자가 글을 공개·수정하면 API에서 바로 무효화한다.
export const revalidate = 3600;

const PAGE_URL = 'https://hanun-it.com/board';
const DESCRIPTION = '한눈IT의 공지사항, 한눈 노트, 업데이트 로그를 모아 두는 곳이에요.';
const PINNED_NOTICES = 3;

export async function generateMetadata(): Promise<Metadata> {
  const posts = await getPublishedPosts(createPublicClient(), 50);
  const hasContent = posts.some(isIndexablePost);
  return {
    title: '게시판',
    description: DESCRIPTION,
    alternates: { canonical: PAGE_URL },
    // 읽을 만한 글이 하나도 없으면 빈 화면이라 색인하지 않는다.
    robots: hasContent ? { index: true, follow: true } : { index: false, follow: true },
    openGraph: {
      title: '게시판 | 한눈IT',
      description: DESCRIPTION,
      url: PAGE_URL,
      siteName: '한눈IT',
      locale: 'ko_KR',
      type: 'website',
    },
  };
}

export default async function BoardPage() {
  const posts = await getPublishedPosts(createPublicClient(), 200);
  // 최근 공지는 맨 위에 고정한다.
  const pinned = posts.filter((p) => p.category === 'notice').slice(0, PINNED_NOTICES);
  const pinnedIds = new Set(pinned.map((p) => p.id));
  const rest = posts.filter((p) => !pinnedIds.has(p.id));

  return (
    <div className="min-h-screen bg-white" style={{ wordBreak: 'keep-all' }}>
      <Header />
      <main className="mx-auto max-w-3xl px-5 py-12 sm:py-16">
        <h1 className="text-3xl font-bold tracking-tight text-gray-900 sm:text-4xl">게시판</h1>
        <p className="mt-3 text-lg leading-relaxed text-gray-600">{DESCRIPTION}</p>
        <div className="mt-10">
          <BoardTabs available={[...new Set(posts.map((p) => p.category))]} />
          <BoardList posts={rest} pinned={pinned} />
        </div>
      </main>
    </div>
  );
}
