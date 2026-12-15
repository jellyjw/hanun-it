'use client';

import React from 'react';

interface CategoryTabsProps {
  selectedCategory: string;
  onCategoryChange: (category: string) => void;
}

const CATEGORIES = [
  { key: 'domestic', label: '국내' },
  { key: 'foreign', label: '해외' },
  { key: 'news', label: 'IT 뉴스' },
  { key: 'ai-data', label: 'AI·데이터' },
  { key: 'personal', label: '개인 블로그' },
  { key: 'videos', label: '인기 영상' },
] as const;

export const CategoryTabs = React.memo(function CategoryTabs({
  selectedCategory,
  onCategoryChange,
}: CategoryTabsProps) {
  return (
    <div className="-mx-1 mt-5 overflow-x-auto px-1 pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
      <div className="flex gap-2" role="group" aria-label="카테고리">
        {CATEGORIES.map(({ key, label }) => {
          const active = selectedCategory === key;
          return (
            <button
              key={key}
              type="button"
              aria-pressed={active}
              onClick={() => onCategoryChange(key)}
              className={`h-10 whitespace-nowrap rounded-full px-4 text-[15px] font-semibold transition-colors duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500 focus-visible:ring-offset-2 ${
                active
                  ? 'bg-gray-900 text-white'
                  : 'border border-gray-200 bg-white text-gray-700 hover:bg-gray-50 active:bg-gray-100'
              }`}
            >
              {label}
            </button>
          );
        })}
      </div>
    </div>
  );
});
