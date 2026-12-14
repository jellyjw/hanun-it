import type { Metadata } from 'next';
import Link from 'next/link';
import { createPublicClient } from '@/utils/supabase/server';
import { Header } from '@/components/header/Header';
import { getPublishedPicks, pickExcerpt } from '@/lib/picks';

// 공개 데이터만 읽으므로 ISR. 관리자가 픽을 공개·수정하면 API에서 바로 무효화한다.
export const revalidate = 3600;

const PAGE_URL = 'https://hanun-it.com/picks';

export async function generateMetadata(): Promise<Metadata> {
  const picks = await getPublishedPicks(createPublicClient(), 1);
  return {
    title: '이번 주 한눈 픽',
    description: '한눈IT 에디터가 매주 국내외 기술 블로그에서 꼭 읽어볼 글을 골라 추천 이유와 함께 소개합니다.',
    alternates: { canonical: PAGE_URL },
    // 아직 공개된 픽이 없으면 빈 화면이라 색인하지 않는다.
    robots: picks.length > 0 ? { index: true, follow: true } : { index: false, follow: true },
    openGraph: {
      title: '이번 주 한눈 픽 | 한눈IT',
      description: '한눈IT 에디터가 매주 골라 소개하는 기술 아티클',
      url: PAGE_URL,
      siteName: '한눈IT',
      locale: 'ko_KR',
      type: 'website',
    },
  };
}

function formatDate(iso: string | null) {
  return iso ? new Date(iso).toLocaleDateString('ko-KR', { year: 'numeric', month: 'long', day: 'numeric' }) : '';
}

export default async function PicksPage() {
  const picks = await getPublishedPicks(createPublicClient());

  return (
    <div className="min-h-screen bg-white" style={{ wordBreak: 'keep-all' }}>
      <Header />
      <main className="mx-auto max-w-2xl px-5 py-12 sm:py-16">
        <p className="text-sm font-semibold text-blue-500">한눈 픽</p>
        <h1 className="mt-2 text-3xl font-bold tracking-tight text-gray-900 sm:text-4xl">이번 주 한눈 픽</h1>
        <p className="mt-4 text-lg leading-relaxed text-gray-600">
          매주 쏟아지는 기술 글 중에서 한눈IT 에디터가 꼭 읽어볼 만한 글을 골라, 왜 읽어야 하는지 직접 적어 드려요.
        </p>

        {picks.length === 0 ? (
          <div className="mt-12 rounded-2xl bg-gray-50 p-8 text-center">
            <p className="font-semibold text-gray-900">첫 번째 한눈 픽을 준비하고 있어요</p>
            <p className="mt-2 text-sm text-gray-500">그동안 최신 기술 아티클을 둘러보세요.</p>
            <Link
              href="/articles"
              className="mt-5 inline-block rounded-xl bg-blue-500 px-5 py-3 text-sm font-semibold text-white hover:bg-blue-600"
            >
              아티클 보러 가기
            </Link>
          </div>
        ) : (
          <ul className="mt-12 divide-y divide-gray-100">
            {picks.map((pick) => (
              <li key={pick.id}>
                <Link href={`/picks/${pick.slug}`} className="group block py-7">
                  <p className="text-sm text-gray-400">
                    {formatDate(pick.published_at)} · 글 {pick.items.length}개
                  </p>
                  <h2 className="mt-1 text-xl font-bold text-gray-900 group-hover:text-blue-500">{pick.title}</h2>
                  <p className="mt-2 line-clamp-2 leading-relaxed text-gray-600">{pickExcerpt(pick)}</p>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </main>
    </div>
  );
}
