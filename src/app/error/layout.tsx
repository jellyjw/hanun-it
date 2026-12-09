import type { Metadata } from 'next';

// 로그인·개인 화면이나 자체 콘텐츠가 없는 화면은 검색 색인에서 뺀다(광고도 없음).
export const metadata: Metadata = {
  robots: { index: false, follow: false },
};

export default function NoIndexLayout({ children }: { children: React.ReactNode }) {
  return children;
}
