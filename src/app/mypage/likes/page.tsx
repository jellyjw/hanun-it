'use client';

import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import ProtectedRoute from '@/components/auth/ProtectedRoute';
import SiteHeader from '@/components/header/SiteHeader';
import { Button } from '@/components/ui/button';
import Link from 'next/link';
import ArticleCard from '../components/ArticleCard';
import { LikedArticlesResponse } from '@/types/user';

export default function LikedArticlesPage() {
  const [page, setPage] = useState(1);
  const limit = 10;

  const { data, isLoading } = useQuery<LikedArticlesResponse>({
    queryKey: ['mypage', 'likes', 'all', page],
    queryFn: async () => {
      const response = await fetch(`/api/users/me/likes?page=${page}&limit=${limit}`);
      if (!response.ok) throw new Error('좋아요 목록을 불러오지 못했어요.');
      return response.json();
    },
    staleTime: 1000 * 60,
  });

  return (
    <ProtectedRoute>
      <SiteHeader />
      <div className="mx-auto max-w-2xl px-5 pb-24 pt-10 sm:pt-14">
        <div className="mb-6">
          <Link href="/mypage" className="text-[14px] font-medium text-gray-500 transition-colors hover:text-gray-900">
            &larr; 마이페이지
          </Link>
          <h1 className="mt-3 text-[24px] font-bold tracking-[-0.02em] text-gray-900">좋아요한 글</h1>
          {/* {data?.pagination && <p className="text-muted-foreground mt-0.5 text-sm">{data.pagination.total}개</p>} */}
        </div>

        <div className="space-y-1">
          {isLoading ? (
            Array.from({ length: 5 }).map((_, i) => (
              <div key={i} className="flex animate-pulse items-center gap-4 py-3">
                <div className="h-[60px] w-[84px] shrink-0 rounded-[6px] bg-gray-100" />
                <div className="flex-1 space-y-2 py-0.5">
                  <div className="h-3.5 w-3/4 rounded bg-gray-100" />
                  <div className="h-3 w-1/2 rounded bg-gray-100" />
                </div>
              </div>
            ))
          ) : !data?.articles || data.articles.length === 0 ? (
            <p className="py-16 text-center text-[15px] text-gray-500">아직 좋아요한 글이 없어요.</p>
          ) : (
            data.articles.map((article) => <ArticleCard key={article.id} article={article} />)
          )}
        </div>

        {data?.pagination && data.pagination.totalPages > 1 && (
          <div className="mt-8 flex items-center justify-center gap-3">
            <Button
              variant="outline"
              size="sm"
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              disabled={!data.pagination.hasPrev}
            >
              이전
            </Button>
            <span className="text-[13px] tabular-nums text-gray-500">
              {data.pagination.page} / {data.pagination.totalPages}
            </span>
            <Button
              variant="outline"
              size="sm"
              onClick={() => setPage((p) => p + 1)}
              disabled={!data.pagination.hasNext}
            >
              다음
            </Button>
          </div>
        )}
      </div>
    </ProtectedRoute>
  );
}
