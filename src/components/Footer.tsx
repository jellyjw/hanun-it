import dayjs from 'dayjs';
import Link from 'next/link';
import { Logo } from '@/components/brand/Logo';

const FOOTER_LINKS = [
  { href: '/board', label: '게시판' },
  { href: '/about', label: '소개' },
  { href: '/contact', label: '문의하기' },
  { href: '/terms', label: '이용약관' },
  { href: '/privacy', label: '개인정보처리방침' },
];

const Footer = () => {
  return (
    <footer className="mt-16 bg-gray-50">
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6">
        <div className="flex flex-col gap-8 sm:flex-row sm:items-start sm:justify-between">
          <div className="max-w-md">
            <Link href="/" aria-label="한눈IT 홈" className="inline-block">
              <Logo size={26} />
            </Link>
            <p className="mt-3 text-[15px] leading-relaxed text-gray-600">
              국내외 IT 아티클과 뉴스를 매일 모아서, 핵심만 한눈에 볼 수 있게 정리해요.
            </p>
          </div>
          <nav
            aria-label="사이트 정보"
            className="flex flex-wrap gap-x-5 gap-y-2 text-[14px] font-medium text-gray-700"
          >
            {FOOTER_LINKS.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                className="underline-offset-4 transition-colors hover:text-gray-900 hover:underline"
              >
                {link.label}
              </Link>
            ))}
          </nav>
        </div>

        <div className="mt-10 flex flex-col gap-1 border-t border-gray-200 pt-6 text-[13px] text-gray-500 sm:flex-row sm:justify-between">
          <span>&copy; {dayjs().year()} 한눈IT</span>
          <a href="mailto:hanun.help@gmail.com" className="hover:text-gray-700">
            hanun.help@gmail.com
          </a>
        </div>
      </div>
    </footer>
  );
};

export default Footer;
