import Link from 'next/link';

interface InfoPageShellProps {
  title: string;
  subtitle?: string;
  children: React.ReactNode;
}

/** 소개·문의·약관처럼 글로 된 정적 안내 페이지의 공통 틀. 서버 컴포넌트라 HTML에 본문이 그대로 들어간다. */
export function InfoPageShell({ title, subtitle, children }: InfoPageShellProps) {
  return (
    <div className="min-h-screen bg-white text-gray-800">
      <div className="mx-auto max-w-4xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="mb-8 border-b border-gray-200 pb-6">
          <Link href="/articles" className="text-sm font-medium text-purple-600 hover:text-purple-800">
            &larr; 한눈IT 홈으로 돌아가기
          </Link>
          <h1 className="mt-4 text-3xl font-bold tracking-tight text-gray-900 sm:text-4xl">{title}</h1>
          {subtitle && <p className="mt-2 text-sm text-gray-500">{subtitle}</p>}
        </div>
        <div className="space-y-8 leading-relaxed text-gray-700">{children}</div>
      </div>
    </div>
  );
}

export function InfoSection({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section>
      <h2 className="mb-3 text-xl font-semibold text-gray-900">{title}</h2>
      {children}
    </section>
  );
}
