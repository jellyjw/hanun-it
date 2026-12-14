'use client';

import { useForm } from 'react-hook-form';
import { Search, Loader2, X } from 'lucide-react';
import { SearchFormData } from '@/types/search';
import { useEffect } from 'react';

interface SearchInputProps {
  onSearch: (searchValue: string) => void;
  isSearching?: boolean;
  placeholder?: string;
  initialValue?: string;
}

export default function SearchInput({
  onSearch,
  isSearching = false,
  placeholder = '제목, 내용, 출처로 검색',
  initialValue = '',
}: SearchInputProps) {
  const { register, watch, setValue, reset } = useForm<SearchFormData>({
    defaultValues: { query: initialValue },
  });

  const query = watch('query');

  // query 값이 변경될 때마다 부모 컴포넌트에 알림
  useEffect(() => {
    onSearch(query || '');
  }, [query, onSearch]);

  const handleClear = () => {
    reset();
    onSearch('');
  };

  return (
    <div className="relative w-full">
      <div className="relative">
        <Search
          className="pointer-events-none absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-gray-500"
          aria-hidden="true"
        />
        <input
          {...register('query')}
          type="text"
          placeholder={placeholder}
          aria-label="아티클 검색"
          className="h-12 w-full rounded-xl border border-transparent bg-gray-100 pl-12 pr-12 text-[15px] text-gray-900 outline-none transition-colors duration-200 placeholder:text-gray-500 focus:border-brand-500 focus:bg-white focus:ring-1 focus:ring-brand-500"
        />
        {query && !isSearching && (
          <button
            type="button"
            onClick={handleClear}
            aria-label="검색어 지우기"
            className="absolute right-2 top-1/2 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full text-gray-500 transition-colors hover:bg-gray-200 hover:text-gray-900"
          >
            <X className="h-4 w-4" />
          </button>
        )}
        {isSearching && (
          <div className="absolute right-4 top-0 flex h-full items-center">
            <Loader2 className="h-4 w-4 animate-spin text-brand-600" />
          </div>
        )}
      </div>
    </div>
  );
}
