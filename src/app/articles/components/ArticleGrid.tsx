'use client';

import { ArticleCard } from '@/components/articles/ArticleCard';
import { ArticleCardData } from '@/types/articles';

interface ArticleGridProps {
  articles: ArticleCardData[];
  selectedCategory: string;
  searchValue: string;
  failedImages: Set<string>;
  onImageError: (articleId: string) => void;
}

function EmptyState({ selectedCategory, searchValue }: { selectedCategory: string; searchValue: string }) {
  const title =
    selectedCategory === 'videos'
      ? '영상을 불러오지 못했어요'
      : searchValue.trim()
        ? '검색 결과가 없어요'
        : '아직 올라온 글이 없어요';
  const description =
    selectedCategory === 'videos'
      ? 'YouTube에서 영상을 가져오지 못했어요.\n잠시 후 다시 시도해 주세요.'
      : searchValue.trim()
        ? '다른 단어로 검색해 보세요.'
        : '새 글이 들어오면 여기에 바로 보여드릴게요.';

  return (
    <div className="col-span-full">
      <div className="rounded-3xl bg-gray-50 py-20 text-center sm:py-28">
        <div className="mx-auto max-w-md px-4">
          <h3 className="mb-2 text-[20px] font-bold text-gray-900">{title}</h3>
          <p className="whitespace-pre-wrap text-[15px] leading-relaxed text-gray-600">{description}</p>
        </div>
      </div>
    </div>
  );
}

/** 아티클/영상 카드 그리드. 데이터가 없으면 빈 상태를 보여준다. */
export function ArticleGrid({ articles, selectedCategory, searchValue, failedImages, onImageError }: ArticleGridProps) {
  return (
    <div className="grid grid-cols-1 gap-x-5 gap-y-9 sm:grid-cols-2 lg:grid-cols-3 lg:gap-x-6 lg:gap-y-10">
      {articles.length > 0 ? (
        articles.map((article) => (
          <ArticleCard
            key={article.id}
            article={article}
            selectedCategory={selectedCategory}
            failedImages={failedImages}
            onImageError={onImageError}
          />
        ))
      ) : (
        <EmptyState selectedCategory={selectedCategory} searchValue={searchValue} />
      )}
    </div>
  );
}
