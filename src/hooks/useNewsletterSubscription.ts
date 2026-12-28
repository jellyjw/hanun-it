'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useAuth } from '@/hooks/useAuth';
import { useToast } from '@/hooks/use-toast';

async function requestSubscription(path: 'subscribe' | 'unsubscribe') {
  const response = await fetch(`/api/newsletter/${path}`, { method: 'POST' });
  return (await response.json()) as { success: boolean; error?: string };
}

/**
 * 뉴스레터 구독 상태와 구독·해지 동작. 사이드바 카드, 배너, 마이페이지가 같은 캐시를 써서
 * 한 곳에서 구독하면 나머지도 바로 바뀌고, 상태 조회 API도 화면마다 한 번만 부른다.
 */
export function useNewsletterSubscription() {
  const { user, loading: authLoading } = useAuth();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const queryKey = ['newsletter-subscription', user?.id];

  const { data: isSubscribed = false, isLoading } = useQuery({
    queryKey,
    queryFn: async (): Promise<boolean> => {
      const response = await fetch('/api/newsletter/subscribe');
      const result = await response.json();
      if (!result.success) throw new Error(result.error ?? '구독 상태를 불러오지 못했습니다.');
      return result.data.isSubscribed;
    },
    enabled: !!user,
    staleTime: 1000 * 60 * 30, // 30분. 구독·해지하면 아래에서 바로 갱신한다.
    gcTime: 1000 * 60 * 30,
    retry: false,
  });

  const mutation = useMutation({
    mutationFn: requestSubscription,
    onSuccess: async (result, path) => {
      if (result.success) {
        // 진행 중이던 상태 조회가 늦게 도착해 새 상태를 덮지 않게 먼저 취소한다.
        await queryClient.cancelQueries({ queryKey });
        queryClient.setQueryData(queryKey, path === 'subscribe');
        toast(
          path === 'subscribe'
            ? {
                title: '뉴스레터를 구독했어요',
                description: '매주 월요일 아침에 보내 드릴게요.',
                variant: 'success',
              }
            : { title: '구독을 취소했어요', variant: 'success' },
        );
        return;
      }
      toast({
        title: path === 'subscribe' ? '구독하지 못했어요' : '구독을 취소하지 못했어요',
        description: result.error,
        variant: 'error',
      });
    },
    onError: () => {
      toast({ title: '연결이 불안정해요', description: '잠시 후 다시 시도해 주세요.', variant: 'error' });
    },
  });

  return {
    user,
    authLoading,
    isSubscribed,
    /** 로그인 여부나 구독 여부를 아직 모르는 상태 */
    loading: authLoading || isLoading,
    pending: mutation.isPending,
    subscribe: () => mutation.mutate('subscribe'),
    unsubscribe: () => mutation.mutate('unsubscribe'),
  };
}
