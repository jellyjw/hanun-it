'use client';

import ProtectedRoute from '@/components/auth/ProtectedRoute';
import SiteHeader from '@/components/header/SiteHeader';
import ProfileSection from './components/ProfileSection';
import PasswordChangeForm from './components/PasswordChangeForm';
import LikedArticlesSection from './components/LikedArticlesSection';
import RecentViewsSection from './components/RecentViewsSection';
import NewsletterSection from './components/NewsletterSection';
import DeleteAccountSection from './components/DeleteAccountSection';

export default function MyPage() {
  return (
    <ProtectedRoute>
      <SiteHeader />
      <div className="mx-auto max-w-2xl px-5 pb-24 pt-10 sm:pt-14">
        <ProfileSection />

        <div className="mt-12 space-y-12">
          <LikedArticlesSection />
          <RecentViewsSection />

          <section aria-labelledby="settings-title">
            <h2 id="settings-title" className="text-[18px] font-bold text-gray-900">
              설정
            </h2>
            <div className="mt-3 divide-y divide-gray-100 border-y border-gray-100">
              <NewsletterSection />
              <PasswordChangeForm />
            </div>
          </section>
        </div>

        <DeleteAccountSection />
      </div>
    </ProtectedRoute>
  );
}
