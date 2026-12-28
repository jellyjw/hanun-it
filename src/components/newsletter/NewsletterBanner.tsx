'use client';

import Link from 'next/link';
import { useState } from 'react';
import { PeekingLetter } from '@/components/newsletter/PeekingLetter';
import { useNewsletterSubscription } from '@/hooks/useNewsletterSubscription';

const COPY = {
  list: {
    title: '바쁜 주엔 월요일 메일만 읽어도 돼요',
    description: '지난주 많이 읽힌 글과 새 아티클을 매주 월요일 아침에 보내 드려요.',
  },
  article: {
    title: '이런 글, 월요일마다 메일로 받아 보세요',
    description: '지난주 많이 읽힌 글과 새 아티클을 한 통에 담아 보내 드려요.',
  },
};

const buttonClass =
  'inline-flex h-12 w-full items-center justify-center rounded-[14px] bg-brand-600 px-6 text-[16px] font-bold text-white transition-colors duration-200 hover:bg-brand-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500 focus-visible:ring-offset-2 active:bg-brand-800 disabled:cursor-not-allowed disabled:opacity-60 sm:w-auto';

interface NewsletterBannerProps {
  placement: keyof typeof COPY;
  className?: string;
}

/**
 * 목록 중간과 기사 하단에 넣는 뉴스레터 구독 배너. 이미 구독한 사람에게는 보이지 않는다.
 * 대부분의 방문자는 비로그인이라 상태를 확인하는 동안에도 자리를 그려 두어 화면이 밀리지 않게 한다.
 */
export function NewsletterBanner({ placement, className = '' }: NewsletterBannerProps) {
  const { user, authLoading, isSubscribed, loading, pending, subscribe } = useNewsletterSubscription();
  // 이 배너에서 방금 구독했다면 바로 사라지지 않고 완료 문구를 보여 준다.
  const [subscribedHere, setSubscribedHere] = useState(false);

  if (isSubscribed && !subscribedHere) return null;

  const done = isSubscribed && subscribedHere;
  const { title, description } = COPY[placement];

  return (
    <aside
      aria-label="뉴스레터 구독"
      className={`group/banner relative flex flex-col justify-center overflow-hidden rounded-3xl bg-brand-50 px-6 py-6 sm:min-h-[193px] sm:px-8 sm:py-8 ${className}`}
    >
      <div className="relative z-10" aria-live="polite">
        <div className="pr-[104px] sm:pr-[208px]">
          <p className="text-[19px] font-bold leading-snug tracking-tight text-gray-900 sm:text-[22px]">
            {done ? '구독했어요. 월요일 아침에 만나요' : title}
          </p>
          <p className="mt-1.5 text-[15px] leading-relaxed text-gray-600">
            {done ? '구독은 마이페이지에서 언제든 취소할 수 있어요.' : description}
          </p>
        </div>

        {!done && (
          <div className="mt-5">
            {!authLoading && !user ? (
              <Link href="/auth/login" className={buttonClass}>
                로그인하고 구독하기
              </Link>
            ) : (
              <button
                type="button"
                disabled={loading || pending}
                onClick={() => {
                  setSubscribedHere(true);
                  subscribe();
                }}
                className={buttonClass}
              >
                {pending ? '처리하고 있어요' : '구독하기'}
              </button>
            )}
          </div>
        )}
      </div>

      <PeekingLetter
        tucked={done}
        className="absolute right-4 top-6 w-[96px] rounded-b-xl sm:bottom-0 sm:right-8 sm:top-auto sm:w-[184px] sm:rounded-none"
      />
    </aside>
  );
}
