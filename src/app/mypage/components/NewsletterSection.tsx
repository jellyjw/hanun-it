'use client';

import { useState, useEffect } from 'react';
import { useAuth } from '@/hooks/useAuth';
import { useToast } from '@/hooks/use-toast';

export default function NewsletterSection() {
  const { user } = useAuth();
  const { toast } = useToast();
  const [isSubscribed, setIsSubscribed] = useState(false);
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState(false);

  useEffect(() => {
    if (user) {
      fetchSubscriptionStatus();
    } else {
      setIsSubscribed(false);
      setLoading(false);
    }
  }, [user]);

  async function fetchSubscriptionStatus() {
    try {
      setLoading(true);
      const response = await fetch('/api/newsletter/subscribe');
      const data = await response.json();

      if (data.success) {
        setIsSubscribed(data.data.isSubscribed);
      }
    } catch (error) {
      console.error('Failed to fetch subscription status:', error);
    } finally {
      setLoading(false);
    }
  }

  async function handleSubscribe() {
    try {
      setActionLoading(true);
      const response = await fetch('/api/newsletter/subscribe', {
        method: 'POST',
      });
      const data = await response.json();

      if (data.success) {
        setIsSubscribed(true);
        toast({ title: '뉴스레터를 구독했어요', description: '매주 월요일 아침에 보내 드릴게요.', variant: 'success' });
      } else {
        toast({
          title: '구독하지 못했어요',
          description: data.error,
          variant: 'error',
        });
      }
    } catch (error) {
      toast({
        title: '연결이 불안정해요',
        description: '잠시 후 다시 시도해 주세요.',
        variant: 'error',
      });
    } finally {
      setActionLoading(false);
    }
  }

  async function handleUnsubscribe() {
    try {
      setActionLoading(true);
      const response = await fetch('/api/newsletter/unsubscribe', {
        method: 'POST',
      });
      const data = await response.json();

      if (data.success) {
        setIsSubscribed(false);
        toast({
          title: '구독을 취소했어요',
          variant: 'success',
        });
      } else {
        toast({
          title: '구독을 취소하지 못했어요',
          description: data.error,
          variant: 'error',
        });
      }
    } catch (error) {
      toast({
        title: '연결이 불안정해요',
        description: '잠시 후 다시 시도해 주세요.',
        variant: 'error',
      });
    } finally {
      setActionLoading(false);
    }
  }

  const busy = loading || actionLoading;

  return (
    <div className="flex items-center gap-4 py-5">
      <div className="min-w-0 flex-1">
        <p id="newsletter-label" className="text-[16px] font-semibold text-gray-900">
          주간 뉴스레터
        </p>
        <p className="mt-0.5 text-[14px] leading-relaxed text-gray-500">
          매주 월요일, 지난주 많이 읽힌 글을 메일로 보내 드려요.
        </p>
      </div>
      <button
        type="button"
        role="switch"
        aria-checked={isSubscribed}
        aria-labelledby="newsletter-label"
        disabled={busy}
        onClick={isSubscribed ? handleUnsubscribe : handleSubscribe}
        className={`relative inline-flex h-[30px] w-[50px] shrink-0 items-center rounded-full transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500 focus-visible:ring-offset-2 disabled:cursor-wait ${
          isSubscribed ? 'bg-brand-500' : 'bg-gray-200'
        } ${loading ? 'opacity-40' : ''}`}
      >
        <span
          aria-hidden
          className={`inline-block h-[26px] w-[26px] rounded-full bg-white shadow-[0_1px_3px_rgba(0,0,0,0.2)] transition-transform motion-reduce:transition-none ${
            isSubscribed ? 'translate-x-[22px]' : 'translate-x-[2px]'
          }`}
        />
      </button>
    </div>
  );
}
