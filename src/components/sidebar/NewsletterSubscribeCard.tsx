'use client';

import React from 'react';
import { useRouter } from 'next/navigation';
import { useNewsletterSubscription } from '@/hooks/useNewsletterSubscription';

const NEWSLETTER_TITLE = '뉴스레터 구독';
const NEWSLETTER_DESCRIPTION = '매주 월요일 아침, 지난주 많이 읽힌 글과\n새 아티클을 메일로 보내드려요.';

interface NewsletterSubscribeCardProps {
  className?: string;
}

export const NewsletterSubscribeCard = React.memo(function NewsletterSubscribeCard({
  className,
}: NewsletterSubscribeCardProps) {
  const router = useRouter();
  const { user, isSubscribed, loading, pending, subscribe, unsubscribe } = useNewsletterSubscription();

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
            onClick={unsubscribe}
            disabled={pending}
            className="mt-5 h-12 w-full rounded-[14px] bg-white text-[16px] font-semibold text-gray-700 transition-colors duration-200 hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-30"
          >
            {pending ? '처리하고 있어요' : '구독 취소하기'}
          </button>
        ) : (
          <button
            type="button"
            onClick={user ? subscribe : () => router.push('/auth/login')}
            disabled={pending}
            className="mt-5 h-12 w-full rounded-[14px] bg-brand-600 text-[16px] font-bold text-white transition-colors duration-200 hover:bg-brand-700 active:bg-brand-800 disabled:cursor-not-allowed disabled:opacity-30"
          >
            {pending ? '처리하고 있어요' : user ? '구독하기' : '로그인하고 구독하기'}
          </button>
        )}
      </section>
    </div>
  );
});
