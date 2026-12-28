'use client';

import { useNewsletterSubscription } from '@/hooks/useNewsletterSubscription';

export default function NewsletterSection() {
  const { isSubscribed, loading, pending, subscribe, unsubscribe } = useNewsletterSubscription();
  const busy = loading || pending;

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
        onClick={isSubscribed ? unsubscribe : subscribe}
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
