'use client';

import React from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { Eye, Heart, Play } from 'lucide-react';
import FallbackThumbnail from '@/components/FallbackThumbnail';
import { ArticleCardData } from '@/types/articles';
import { publicDescription } from '@/utils/articleQuality';

interface ArticleCardProps {
  article: ArticleCardData;
  selectedCategory: string;
  failedImages: Set<string>;
  onImageError: (articleId: string) => void;
}

// 카드가 이동할 경로. 영상은 영상 상세로, 그 외는 아티클 상세로 이동한다.
function getArticleHref(article: ArticleCardData, selectedCategory: string): string {
  if (article.category === 'videos' && article.videoId) {
    return `/videos/${article.videoId}`;
  }
  const fromParam = selectedCategory ? `?from=${selectedCategory}` : '';
  return `/articles/${article.id}${fromParam}`;
}

function preprocessThumbnail(article: Pick<ArticleCardData, 'thumbnail' | 'source_name' | 'category'>): string {
  let thumbnail = article.thumbnail;

  if (thumbnail.includes('https://techblog.woowa.in')) {
    thumbnail = thumbnail.replace('https://techblog.woowa.in', 'https://techblog.woowahan.com');
  } else if (thumbnail === '' && article.source_name === '우아한형제들 기술블로그') {
    return 'https://techblog.woowahan.com/wp-content/uploads/2023/02/2023-%EC%9A%B0%EC%95%84%ED%95%9C%ED%85%8C%ED%81%AC-%EB%A1%9C%EA%B3%A0-2-e1675772695839.png';
  }

  if ((article.category as string) === 'videos' && thumbnail.includes('i.ytimg.com')) {
    thumbnail = thumbnail
      .replace(/maxresdefault\.jpg/g, 'mqdefault.jpg')
      .replace(/hqdefault\.jpg/g, 'mqdefault.jpg')
      .replace(/sddefault\.jpg/g, 'mqdefault.jpg')
      .replace(/hq720\.jpg/g, 'mqdefault.jpg')
      .replace(/maxresdefault\.webp/g, 'mqdefault.jpg')
      .replace(/hqdefault\.webp/g, 'mqdefault.jpg')
      .replace(/sddefault\.webp/g, 'mqdefault.jpg');

    if (!thumbnail.includes('mqdefault') && thumbnail.includes('i.ytimg.com')) {
      const videoIdMatch = thumbnail.match(/vi\/([^\/]+)\//);
      if (videoIdMatch) {
        thumbnail = `https://i.ytimg.com/vi/${videoIdMatch[1]}/mqdefault.jpg`;
      }
    }
  }

  return thumbnail;
}

export const ArticleCard = React.memo(function ArticleCard({
  article,
  selectedCategory,
  failedImages,
  onImageError,
}: ArticleCardProps) {
  const isVideo = article.category === 'videos';
  const blurb = isVideo ? article.description : publicDescription(article);
  const showImage =
    (article.thumbnail || (article.thumbnail === '' && article.source_name === '우아한형제들 기술블로그')) &&
    !failedImages.has(article.id);

  return (
    <Link
      href={getArticleHref(article, selectedCategory)}
      className="group flex w-full flex-col gap-3 rounded-[8px] outline-none focus-visible:ring-2 focus-visible:ring-brand-500 focus-visible:ring-offset-4"
    >
      {/* 썸네일 */}
      <div className="relative aspect-video w-full overflow-hidden rounded-[8px] bg-gray-100">
        {showImage ? (
          <Image
            src={preprocessThumbnail(article)}
            alt=""
            fill
            className="object-cover transition-transform duration-200 ease-out group-hover:scale-[1.03]"
            sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
            loading="lazy"
            priority={false}
            onError={() => onImageError(article.id)}
          />
        ) : (
          <FallbackThumbnail
            title={article.title}
            category={undefined}
            sourceName={article.source_name}
            isDomestic={article.is_domestic}
          />
        )}
        {/* 누르는 동안 살짝 어두워지는 덮개 */}
        <div className="pointer-events-none absolute inset-0 rounded-[8px] ring-1 ring-inset ring-black/[0.04] transition-colors duration-200 group-hover:bg-black/[0.03] group-active:bg-black/10" />

        {isVideo && (
          <>
            <div className="absolute inset-0 flex items-center justify-center">
              <div className="flex h-11 w-11 items-center justify-center rounded-full bg-black/55 backdrop-blur-sm">
                <Play className="ml-0.5 h-5 w-5 text-white" fill="currentColor" />
              </div>
            </div>
            {article.duration && (
              <div className="absolute bottom-2 right-2 rounded-md bg-black/75 px-1.5 py-0.5 text-xs font-medium tabular-nums text-white">
                {article.duration}
              </div>
            )}
          </>
        )}
      </div>

      {/* 내용 */}
      <div className="flex flex-1 flex-col gap-1.5 px-0.5">
        <div className="flex items-center gap-2 text-[13px]">
          <span className="truncate font-semibold text-gray-700">{article.source_name}</span>
          <span className="shrink-0 text-gray-500">
            {new Date(article.pub_date).toLocaleDateString('ko-KR', { month: 'long', day: 'numeric' })}
          </span>
        </div>
        <h3 className="line-clamp-2 text-[17px] font-bold leading-snug tracking-tight text-gray-900">
          {article.title}
        </h3>
        {blurb && <p className="line-clamp-2 text-[15px] leading-relaxed text-gray-600">{blurb}</p>}
        {isVideo && article.view_count ? (
          <div className="mt-1 flex items-center gap-1 text-[13px] text-gray-500">
            <Eye className="h-3.5 w-3.5" aria-hidden="true" />
            <span className="tabular-nums">조회수 {article.view_count.toLocaleString()}회</span>
          </div>
        ) : (article.like_count || 0) > 0 ? (
          <div className="mt-1 flex items-center gap-1 text-[13px] text-gray-500">
            <Heart className="h-3.5 w-3.5" aria-hidden="true" />
            <span className="tabular-nums">좋아요 {article.like_count}</span>
          </div>
        ) : null}
      </div>
    </Link>
  );
});
