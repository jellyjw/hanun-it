'use client';

import ActivitySection from './ActivitySection';

export default function RecentViewsSection() {
  return (
    <ActivitySection
      title="최근 읽은 글"
      queryKey="views"
      endpoint="/api/users/me/views"
      moreHref="/mypage/views"
      emptyText="읽은 글이 아직 없어요. 읽은 글은 여기에 순서대로 남아요."
    />
  );
}
