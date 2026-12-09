'use client';

import Script from 'next/script';
import { useEffect } from 'react';

declare global {
  interface Window {
    adsbygoogle: any[];
  }
}

export const ADSENSE_CLIENT = 'ca-pub-7127894498153967';

/**
 * 기사 본문 광고. 애드센스 스크립트를 이 컴포넌트가 직접 불러오므로
 * 광고는 이 컴포넌트를 렌더한 화면(= AI 요약이 있는 기사 상세)에만 나온다.
 * 콘텐츠가 없거나 가치가 낮은 화면에서는 이 컴포넌트를 렌더하지 말 것.
 */
export default function InArticleAd() {
  useEffect(() => {
    try {
      (window.adsbygoogle = window.adsbygoogle || []).push({});
    } catch (err) {
      console.error('AdSense error:', err);
    }
  }, []);

  return (
    <div className="my-8 flex justify-center">
      <Script
        id="adsbygoogle-js"
        src={`https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${ADSENSE_CLIENT}`}
        strategy="afterInteractive"
        crossOrigin="anonymous"
      />
      <ins
        className="adsbygoogle"
        style={{ display: 'block', textAlign: 'center' }}
        data-ad-layout="in-article"
        data-ad-format="fluid"
        data-ad-client={ADSENSE_CLIENT}
        data-ad-slot="5398685739"
      />
    </div>
  );
}
