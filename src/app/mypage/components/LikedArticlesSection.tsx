'use client';

import ActivitySection from './ActivitySection';

export default function LikedArticlesSection() {
  return (
    <ActivitySection
      title="좋아요한 글"
      queryKey="likes"
      endpoint="/api/users/me/likes"
      moreHref="/mypage/likes"
      emptyText="마음에 드는 글에 좋아요를 누르면 여기에 모아 둘게요."
    />
  );
}
