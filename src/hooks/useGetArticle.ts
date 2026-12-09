import { useQuery } from '@tanstack/react-query';
import { ArticleResponse } from '@/types/articles';

/**
 * 기사 상세 조회.
 * 상세 페이지는 서버(ISR)에서 이미 기사를 받아오므로 initialData로 넘기면 마운트 시 API를 다시 부르지 않는다.
 * (이전엔 방문마다 /api/articles/[id]가 3개 테이블 조회 + 본문 정제를 한 번 더 해서 Active CPU를 썼다.)
 * 관리자 작업 후의 갱신은 refetch()로 명시적으로 한다.
 */
export function useGetArticle(articleId: string, initialData?: ArticleResponse) {
  return useQuery<ArticleResponse>({
    queryKey: ['article', articleId],
    queryFn: async () => {
      const response = await fetch(`/api/articles/${articleId}`);
      if (!response.ok) {
        throw new Error('Failed to fetch article');
      }
      return response.json();
    },
    initialData,
    staleTime: 60 * 60 * 1000, // 1시간
    gcTime: 30 * 60 * 1000, // 30분
    refetchOnWindowFocus: false,
  });
}
