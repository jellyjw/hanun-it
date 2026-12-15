'use client';

import { Header } from './Header';

const noopAsync = async () => {};

/** 관리자 수집 버튼이 필요 없는 화면(로그인, 마이페이지)에서 쓰는 헤더 */
export default function SiteHeader() {
  return <Header handleRefreshRSS={noopAsync} />;
}
