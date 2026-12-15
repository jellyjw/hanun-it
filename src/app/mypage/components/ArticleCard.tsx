'use client';

import { MyPageArticle } from '@/types/user';
import Image from 'next/image';
import Link from 'next/link';
import dayjs from 'dayjs';
import relativeTime from 'dayjs/plugin/relativeTime';
import 'dayjs/locale/ko';

dayjs.extend(relativeTime);
dayjs.locale('ko');

interface ArticleCardProps {
  article: MyPageArticle;
}

/** 마이페이지 목록의 한 줄: 작은 썸네일, 제목 두 줄, 출처와 시간 */
export default function ArticleCard({ article }: ArticleCardProps) {
  return (
    <Link
      href={`/articles/${article.id}`}
      className="group -mx-3 flex items-center gap-4 rounded-xl px-3 py-3 transition-colors hover:bg-gray-50"
    >
      <div className="relative h-[60px] w-[84px] shrink-0 overflow-hidden rounded-[6px] bg-gray-100">
        {article.thumbnail ? (
          <Image src={article.thumbnail} alt="" fill className="object-cover" sizes="84px" />
        ) : (
          <div className="flex h-full w-full items-center justify-center px-1 text-center text-[10px] font-semibold leading-tight text-gray-400">
            {article.sourceName}
          </div>
        )}
      </div>

      <div className="min-w-0 flex-1">
        <h3 className="line-clamp-2 text-[15px] font-semibold leading-snug text-gray-900">{article.title}</h3>
        <p className="mt-1 text-[13px] text-gray-500">
          {article.sourceName}
          <span className="mx-1.5 text-gray-300">|</span>
          {dayjs(article.actionAt).fromNow()}
        </p>
      </div>
    </Link>
  );
}
