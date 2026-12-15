'use client';

import Link from 'next/link';
import { useQuery } from '@tanstack/react-query';
import { ChevronRight } from 'lucide-react';
import ArticleCard from './ArticleCard';
import type { MyPageArticle } from '@/types/user';

interface ActivityResponse {
  articles: MyPageArticle[];
  pagination?: { total: number };
}

interface ActivitySectionProps {
  title: string;
  queryKey: string;
  endpoint: string;
  moreHref: string;
  emptyText: string;
}

/** 좋아요한 글, 최근 읽은 글처럼 최근 3개를 보여 주고 전체 목록으로 넘어가는 영역 */
export default function ActivitySection({ title, queryKey, endpoint, moreHref, emptyText }: ActivitySectionProps) {
  const { data, isLoading, error } = useQuery<ActivityResponse>({
    queryKey: ['mypage', queryKey],
    queryFn: async () => {
      const response = await fetch(`${endpoint}?limit=3`);
      if (!response.ok) throw new Error(`${title}을 불러오지 못했어요.`);
      return response.json();
    },
    staleTime: 1000 * 60,
  });

  const total = data?.pagination?.total ?? 0;

  return (
    <section aria-labelledby={`${queryKey}-title`}>
      <div className="flex items-baseline justify-between">
        <h2 id={`${queryKey}-title`} className="text-[18px] font-bold text-gray-900">
          {title}
          {total > 0 && <span className="ml-1.5 text-brand-600">{total}</span>}
        </h2>
        {total > 3 && (
          <Link
            href={moreHref}
            className="inline-flex items-center text-[14px] font-medium text-gray-500 transition-colors hover:text-gray-900"
          >
            전체 보기
            <ChevronRight className="h-4 w-4" aria-hidden />
          </Link>
        )}
      </div>

      <div className="mt-3">
        {isLoading ? (
          [0, 1, 2].map((i) => (
            <div key={i} className="flex animate-pulse items-center gap-4 py-3">
              <div className="h-[60px] w-[84px] shrink-0 rounded-[6px] bg-gray-100" />
              <div className="flex-1 space-y-2">
                <div className="h-4 w-3/4 rounded bg-gray-100" />
                <div className="h-3 w-1/3 rounded bg-gray-100" />
              </div>
            </div>
          ))
        ) : error ? (
          <p className="py-6 text-[14px] text-gray-500">목록을 불러오지 못했어요. 새로고침해 주세요.</p>
        ) : !data?.articles?.length ? (
          <div className="rounded-2xl bg-gray-50 px-5 py-6">
            <p className="text-[14px] text-gray-600">{emptyText}</p>
            <Link
              href="/articles"
              className="mt-2 inline-block text-[14px] font-semibold text-brand-700 hover:underline"
            >
              아티클 보러 가기
            </Link>
          </div>
        ) : (
          data.articles.map((article) => <ArticleCard key={article.id} article={article} />)
        )}
      </div>
    </section>
  );
}
