'use client';

import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/hooks/useAuth';
import { useToast } from '@/hooks/use-toast';

const NEWSLETTER_TITLE = '뉴스레터 구독';
const NEWSLETTER_DESCRIPTION = '매주 월요일 아침, 지난주 많이 읽힌 글과\n새 아티클을 메일로 보내드려요.';

interface NewsletterSubscribeCardProps {
  className?: string;
}

export const NewsletterSubscribeCard = React.memo(function NewsletterSubscribeCard({
  className,
}: NewsletterSubscribeCardProps) {
  const router = useRouter();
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
    if (!user) {
      router.push('/auth/login');
      return;
    }

    try {
      setActionLoading(true);
      const response = await fetch('/api/newsletter/subscribe', {
        method: 'POST',
      });
      const data = await response.json();

      if (data.success) {
        setIsSubscribed(true);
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

  if (loading) {
    return null;
  }

  return (
    <div className={className}>
      <section className="rounded-3xl bg-gray-100 p-6" aria-labelledby="newsletter-title">
        <h3
          id="newsletter-title"
          className="flex items-center gap-1.5 text-[18px] font-bold tracking-tight text-gray-900"
        >
          {NEWSLETTER_TITLE}
          <span aria-hidden="true">💌</span>
        </h3>
        <p className="mt-1.5 whitespace-pre-line text-[15px] leading-relaxed text-gray-600">{NEWSLETTER_DESCRIPTION}</p>

        {isSubscribed ? (
          <button
            type="button"
            onClick={handleUnsubscribe}
            disabled={actionLoading}
            className="mt-5 h-12 w-full rounded-[14px] bg-white text-[16px] font-semibold text-gray-700 transition-colors duration-200 hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-30"
          >
            {actionLoading ? '처리하고 있어요' : '구독 취소하기'}
          </button>
        ) : (
          <button
            type="button"
            onClick={handleSubscribe}
            disabled={actionLoading}
            className="mt-5 h-12 w-full rounded-[14px] bg-brand-600 text-[16px] font-bold text-white transition-colors duration-200 hover:bg-brand-700 active:bg-brand-800 disabled:cursor-not-allowed disabled:opacity-30"
          >
            {actionLoading ? '처리하고 있어요' : user ? '구독하기' : '로그인하고 구독하기'}
          </button>
        )}
      </section>
    </div>
  );
});
