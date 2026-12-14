'use client';

import React from 'react';
import Link from 'next/link';
import { Eye, Heart } from 'lucide-react';
import dayjs from 'dayjs';
import { useGetPopularArticles } from '@/hooks/useGetPopularArticles';

interface WeeklyPopularSidebarProps {
  className?: string;
}

export const WeeklyPopularSidebar = React.memo(function WeeklyPopularSidebar({ className }: WeeklyPopularSidebarProps) {
  const { data: popularData, isLoading } = useGetPopularArticles();

  const formatUpdatedAt = (dateString: string) => dayjs(dateString).format('M월 D일 H시 기준');

  const header = (
    <div className="flex items-baseline justify-between gap-2 px-1">
      <h3 className="text-[18px] font-bold tracking-tight text-gray-900">이번 주 많이 읽은 글</h3>
      {popularData?.updatedAt && (
        <span className="text-[12px] text-gray-500">{formatUpdatedAt(popularData.updatedAt)}</span>
      )}
    </div>
  );

  if (isLoading) {
    return (
      <div className={className}>
        {header}
        <div className="mt-3 space-y-4 px-1" aria-hidden="true">
          {[1, 2, 3].map((i) => (
            <div key={i} className="flex gap-3">
              <div className="h-5 w-4 rounded bg-gray-100" />
              <div className="flex-1 space-y-2">
                <div className="h-4 w-full rounded bg-gray-100" />
                <div className="h-3 w-1/2 rounded bg-gray-100" />
              </div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (!popularData?.articles || popularData.articles.length === 0) {
    return (
      <div className={className}>
        {header}
        <p className="mt-3 rounded-2xl bg-gray-50 p-4 text-center text-[15px] text-gray-600">
          이번 주에는 아직 많이 읽은 글이 없어요.
        </p>
      </div>
    );
  }

  return (
    <div className={className}>
      {header}
      <ol className="mt-2">
        {popularData.articles.map((article, index) => (
          <li key={article.id}>
            <Link
              href={`/articles/${article.id}`}
              className="flex gap-3 rounded-2xl px-1 py-3 transition-colors duration-200 hover:bg-gray-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500"
            >
              <span className="w-5 shrink-0 text-[17px] font-bold tabular-nums text-brand-600">{index + 1}</span>
              <span className="min-w-0 flex-1">
                <span className="line-clamp-2 text-[15px] font-semibold leading-snug text-gray-900">
                  {article.title}
                </span>
                <span className="mt-1 flex items-center gap-2 text-[13px] text-gray-500">
                  <span className="truncate">{article.source_name}</span>
                  {article.view_count && article.view_count > 0 ? (
                    <span className="flex shrink-0 items-center gap-0.5 tabular-nums">
                      <Eye className="h-3 w-3" aria-hidden="true" />
                      {article.view_count}
                    </span>
                  ) : null}
                  <span className="flex shrink-0 items-center gap-0.5 tabular-nums">
                    <Heart className="h-3 w-3" aria-hidden="true" />
                    {article.like_count || 0}
                  </span>
                </span>
              </span>
            </Link>
          </li>
        ))}
      </ol>
    </div>
  );
});
