import type { Metadata, Viewport } from 'next';
import './globals.css';
import { Suspense } from 'react';
import Providers from './providers';
import { Toaster } from '@/components/ui/toaster';
import Footer from '@/components/Footer';
import { Analytics } from '@vercel/analytics/react';
import { SpeedInsights } from '@vercel/speed-insights/next';
import { getSiteUrl, getAbsoluteUrl, getImageUrl } from '@/utils/url';

const SITE_URL = process.env.NEXT_PUBLIC_CUSTOM_DOMAIN || 'https://hanun-it.com';

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: '한눈IT - 국내, 해외의 IT 최신 아티클을 한눈에',
    template: '%s | 한눈IT',
  },
  description:
    '최신 IT 뉴스와 기술 트렌드를 한눈에 확인하세요. 개발자와 IT 전문가를 위한 큐레이션된 콘텐츠를 제공합니다. 국내외 IT 뉴스, 기술 블로그, 개발자 커뮤니티의 인기 콘텐츠를 매일 업데이트합니다.',
  keywords: [
    'IT뉴스',
    '기술뉴스',
    '개발자뉴스',
    '프로그래밍',
    '소프트웨어',
    '하드웨어',
    '스타트업',
    '테크뉴스',
    '기술블로그',
    '개발자커뮤니티',
  ],
  authors: [{ name: '한눈IT Team' }],
  creator: '한눈IT Team',
  publisher: '한눈IT',
  formatDetection: {
    email: false,
    address: false,
    telephone: false,
  },
  alternates: {
    canonical: '/',
    types: {
      'application/rss+xml': '/feed.xml',
    },
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      'max-video-preview': -1,
      'max-image-preview': 'large',
      'max-snippet': -1,
    },
  },
  openGraph: {
    title: '한눈IT - 국내, 해외의 IT 최신 아티클을 한눈에',
    description:
      '최신 IT 뉴스와 기술 트렌드를 한눈에 확인하세요. 개발자와 IT 전문가를 위한 큐레이션된 콘텐츠를 제공합니다.',
    url: SITE_URL,
    siteName: '한눈IT',
    locale: 'ko_KR',
    type: 'website',
    images: [
      {
        url: `${SITE_URL}/logo/code.png`,
        width: 1200,
        height: 630,
        alt: '한눈IT 로고',
      },
    ],
  },
  twitter: {
    card: 'summary_large_image',
    title: '한눈IT - 국내, 해외의 IT 최신 아티클을 한눈에',
    description:
      '최신 IT 뉴스와 기술 트렌드를 한눈에 확인하세요. 개발자와 IT 전문가를 위한 큐레이션된 콘텐츠를 제공합니다.',
    images: [`${SITE_URL}/logo/code.png`],
  },
  other: {
    'google-adsense-account': 'ca-pub-7127894498153967',
  },
};

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  themeColor: [
    { media: '(prefers-color-scheme: light)', color: '#924DBF' },
    { media: '(prefers-color-scheme: dark)', color: '#746186' },
  ],
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="ko" suppressHydrationWarning>
      <head>
        {/*
          애드센스 스크립트는 전역으로 넣지 않는다. 전역으로 넣으면 자동 광고가 로그인·빈 목록·리디렉션 화면에도
          붙어 "게시자 콘텐츠가 없는 화면에 Google 게재 광고" 정책 위반으로 심사에서 거절된다.
          광고는 운영자가 직접 쓴 게시판 글(800자 이상)에서만 InArticleAd가 스크립트와 함께 불러온다.
          기사 상세(다른 사이트 글의 AI 요약)에는 싣지 않는다: 애드센스 "복제된 콘텐츠" 정책.
          사이트 소유 확인은 metadata.other의 google-adsense-account 메타 태그로 한다.
        */}
        <link
          rel="stylesheet"
          as="style"
          crossOrigin=""
          href="https://cdn.jsdelivr.net/gh/orioncactus/pretendard@v1.3.9/dist/web/variable/pretendardvariable.min.css"
        />
      </head>
      <body className="min-h-screen bg-background text-foreground antialiased">
        <Providers>
          <div className="relative flex min-h-screen flex-col">
            <main className="flex-1">{children}</main>
            <Footer />
          </div>
        </Providers>
        <Toaster />
        <Analytics />
        <SpeedInsights />
      </body>
    </html>
  );
}
