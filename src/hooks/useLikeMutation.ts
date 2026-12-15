import { useMutation, useQueryClient } from '@tanstack/react-query';

interface LikeMutationParams {
  articleId: string;
  articleType: 'article' | 'it_news' | 'translated_article';
}

interface LikeResponse {
  success: boolean;
  liked: boolean;
  message: string;
}

interface LikeStatus {
  liked: boolean;
  likeCount: number;
}

interface LikeContext {
  previous?: LikeStatus;
}

/**
 * 좋아요 토글. 누르는 즉시 화면을 바꾸고(낙관적 업데이트) 요청은 뒤에서 보낸다.
 * 예전에는 POST 응답 → likeStatus 다시 조회 → 기사 상세·목록 전체 다시 조회가 끝나야 하트가 바뀌어
 * 서버 왕복 2~3번(매번 Supabase 인증 확인 포함)만큼 늦게 반응했다.
 */
export function useLikeMutation() {
  const queryClient = useQueryClient();

  return useMutation<LikeResponse, Error, LikeMutationParams, LikeContext>({
    mutationFn: async ({ articleId, articleType }) => {
      const response = await fetch(`/api/articles/${articleId}/like`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ articleType }),
      });

      if (!response.ok) {
        throw new Error('좋아요 처리에 실패했습니다.');
      }

      return response.json();
    },
    onMutate: async ({ articleId, articleType }) => {
      const queryKey = ['likeStatus', articleId, articleType];
      await queryClient.cancelQueries({ queryKey });
      const previous = queryClient.getQueryData<LikeStatus>(queryKey);
      if (previous) {
        const liked = !previous.liked;
        queryClient.setQueryData<LikeStatus>(queryKey, {
          ...previous,
          liked,
          likeCount: Math.max(0, previous.likeCount + (liked ? 1 : -1)),
        });
      }
      return { previous };
    },
    onError: (_error, { articleId, articleType }, context) => {
      // 실패하면 누르기 전 상태로 되돌린다.
      if (context?.previous) {
        queryClient.setQueryData(['likeStatus', articleId, articleType], context.previous);
      }
    },
    onSuccess: (data, { articleId, articleType }) => {
      // 서버가 알려준 최종 상태로 맞춘다(여러 탭에서 눌렀을 때 등).
      const queryKey = ['likeStatus', articleId, articleType];
      const current = queryClient.getQueryData<LikeStatus>(queryKey);
      if (current && current.liked !== data.liked) {
        queryClient.setQueryData<LikeStatus>(queryKey, {
          liked: data.liked,
          likeCount: Math.max(0, current.likeCount + (data.liked ? 1 : -1)),
        });
      }
    },
    onSettled: (_data, _error, { articleId, articleType }) => {
      // 정확한 좋아요 수는 화면을 막지 않고 뒤에서 다시 받아온다.
      // 기사 상세·목록 전체를 다시 받아오지는 않는다(좋아요 수 하나 때문에 본문까지 다시 받던 비용).
      queryClient.invalidateQueries({ queryKey: ['likeStatus', articleId, articleType] });
      queryClient.invalidateQueries({ queryKey: ['mypage', 'likes'] });
    },
  });
}
