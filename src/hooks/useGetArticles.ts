import { useQuery, keepPreviousData } from '@tanstack/react-query';
import { ArticlesResponse } from '@/types/articles';

interface UseGetArticlesParams {
  category?: string;
  isDomestic?: string;
  searchValue?: string;
  sort?: string;
  page?: number;
  limit?: number;
  /** 서버에서 미리 가져온 같은 조건의 첫 페이지. 있으면 로딩 없이 바로 보여 주고 뒤에서 새로 받는다. */
  initialData?: ArticlesResponse;
}

export function useGetArticles({
  category = 'domestic',
  isDomestic,
  searchValue = '',
  sort = 'latest',
  page = 1,
  limit = 20,
  initialData,
}: UseGetArticlesParams) {
  return useQuery<ArticlesResponse>({
    queryKey: ['articles', category, isDomestic, searchValue, sort, page, limit],
    queryFn: async () => {
      const params = new URLSearchParams();
      if (category) params.append('category', category);
      if (isDomestic !== undefined) params.append('domestic', isDomestic);
      if (searchValue) params.append('searchValue', searchValue);
      if (sort) params.append('sort', sort);
      if (page) params.append('page', page.toString());
      if (limit) params.append('limit', limit.toString());

      const response = await fetch(`/api/articles?${params.toString()}`);
      if (!response.ok) {
        throw new Error('Failed to fetch articles');
      }
      return response.json();
    },
    placeholderData: keepPreviousData,
    initialData,
    // 서버 데이터는 최대 1시간 묵었을 수 있으니 바로 화면에 쓰되 오래된 것으로 보고 다시 받는다.
    initialDataUpdatedAt: initialData ? 0 : undefined,
    staleTime: category === 'it-news' ? 2 * 60 * 1000 : 5 * 60 * 1000,
    gcTime: 30 * 60 * 1000, // 30분
    retry: 1,
    refetchOnWindowFocus: false,
  });
}
