import type { Metadata } from 'next';
import AuthForm from '@/components/auth/AuthForm';
import SiteHeader from '@/components/header/SiteHeader';

export const metadata: Metadata = {
  title: '로그인',
};

export default function LoginPage() {
  return (
    <>
      <SiteHeader />
      <div className="flex justify-center px-5 pb-24 pt-12 sm:pt-16">
        <div className="w-full max-w-[400px]">
          <AuthForm />
        </div>
      </div>
    </>
  );
}
