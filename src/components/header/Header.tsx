'use client';

import { RefreshCw, ImageIcon, Newspaper } from 'lucide-react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useAuth } from '@/hooks/useAuth';
import { Suspense, type ReactNode } from 'react';
import { Logo } from '@/components/brand/Logo';

interface HeaderProps {
  handleRefreshRSS?: () => Promise<void>;
  handleExtractThumbnails?: () => Promise<void>;
  handleRefreshITNews?: () => Promise<void>;
}

// 토스 디자인 가이드의 버튼 위계: 주요 액션은 파란 채움, 보조 액션은 회색 채움. 높이 40px(M), 라운드 12px.
const primaryBtn =
  'inline-flex h-10 items-center justify-center rounded-xl bg-brand-600 px-4 text-[15px] font-semibold text-white transition-colors duration-200 hover:bg-brand-700 active:bg-brand-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500 focus-visible:ring-offset-2';
const secondaryBtn =
  'inline-flex h-10 items-center justify-center rounded-xl bg-gray-100 px-4 text-[15px] font-semibold text-gray-800 transition-colors duration-200 hover:bg-gray-200 active:bg-gray-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500 focus-visible:ring-offset-2';
const adminBtn =
  'hidden h-8 items-center gap-1.5 rounded-[10px] bg-gray-100 px-3 text-[13px] font-semibold text-gray-700 transition-colors duration-200 hover:bg-gray-200 sm:inline-flex';

const NAV = [
  { href: '/articles', label: '아티클' },
  { href: '/board/category/notice', label: '공지' },
  { href: '/board', label: '게시판' },
  { href: '/about', label: '소개' },
];

/** 지금 주소에 맞는 메뉴 하나만 켠다. 공지 글 목록은 '공지', 그 밖의 게시판 주소는 '게시판'. */
function activeHref(pathname: string): string | null {
  if (pathname.startsWith('/board/category/notice')) return '/board/category/notice';
  if (pathname.startsWith('/board')) return '/board';
  const hit = NAV.find((item) => pathname === item.href || pathname.startsWith(`${item.href}/`));
  return hit?.href ?? null;
}

const navLink = (active: boolean) =>
  `shrink-0 rounded-lg px-3 py-2 text-[15px] font-semibold transition-colors duration-200 hover:bg-gray-100 hover:text-gray-900 ${
    active ? 'text-gray-900' : 'text-gray-600'
  }`;

function NavLinks() {
  const pathname = usePathname() ?? '';
  const current = activeHref(pathname);
  return (
    <>
      {NAV.map((item) => (
        <Link
          key={item.href}
          href={item.href}
          aria-current={current === item.href ? 'page' : undefined}
          className={navLink(current === item.href)}
        >
          {item.label}
        </Link>
      ))}
    </>
  );
}

function HeaderShell({ children }: { children?: ReactNode }) {
  return (
    <header className="sticky top-0 z-50 border-b border-gray-200/70 bg-white/90 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-7xl items-center gap-6 px-4 sm:px-6">
        <Link
          href="/"
          aria-label="한눈IT 홈"
          className="rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500"
        >
          <Logo />
        </Link>
        <nav aria-label="주요 메뉴" className="hidden items-center gap-1 md:flex">
          <NavLinks />
        </nav>
        <div className="ml-auto flex items-center gap-2">{children}</div>
      </div>
      {/* 모바일에서는 메뉴를 로고 줄 아래 한 줄로 둔다. */}
      <nav
        aria-label="주요 메뉴"
        className="-mt-1 flex items-center gap-1 overflow-x-auto px-2 pb-1.5 [scrollbar-width:none] md:hidden"
      >
        <NavLinks />
      </nav>
    </header>
  );
}

function HeaderContent({ handleRefreshRSS, handleExtractThumbnails, handleRefreshITNews }: HeaderProps) {
  const { isAuthenticated, isAdmin, signOut, loading } = useAuth();

  return (
    <HeaderShell>
      {isAdmin && (
        <>
          <Link href="/admin" className={adminBtn}>
            관리자
          </Link>
          <button type="button" onClick={handleRefreshRSS} className={adminBtn}>
            <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
            새로고침
          </button>
          {handleRefreshITNews && (
            <button type="button" onClick={handleRefreshITNews} className={adminBtn}>
              <Newspaper className="h-3.5 w-3.5" aria-hidden="true" />
              IT뉴스
            </button>
          )}
          {handleExtractThumbnails && (
            <button type="button" onClick={handleExtractThumbnails} className={adminBtn}>
              <ImageIcon className="h-3.5 w-3.5" aria-hidden="true" />
              썸네일
            </button>
          )}
        </>
      )}

      {loading ? null : !isAuthenticated ? (
        <Link href="/auth/login" className={primaryBtn}>
          로그인
        </Link>
      ) : (
        <>
          <Link href="/mypage" className={secondaryBtn}>
            <span className="sm:hidden">MY</span>
            <span className="hidden sm:inline">마이페이지</span>
          </Link>
          <button type="button" onClick={signOut} className={secondaryBtn}>
            로그아웃
          </button>
        </>
      )}
    </HeaderShell>
  );
}

// Wrapper component with Suspense boundary
export function Header(props: HeaderProps) {
  return (
    <Suspense fallback={<HeaderShell />}>
      <HeaderContent {...props} />
    </Suspense>
  );
}
