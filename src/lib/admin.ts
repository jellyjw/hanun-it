import { cache } from 'react';
import { SupabaseClient } from '@supabase/supabase-js';
import { createClient } from '@/utils/supabase/server';

/**
 * 서버 전용 관리자 권한 검증
 * - app_metadata.role === 'admin' (서비스 키로만 바꿀 수 있는 값)
 * - 또는 ADMIN_EMAILS 환경 변수(서버 전용, NEXT_PUBLIC_ 아님)에 등록된 이메일
 *
 * user_metadata는 로그인한 사용자가 supabase.auth.updateUser()로 직접 바꿀 수 있으므로
 * 권한 판단에 쓰면 누구나 관리자가 될 수 있다. 절대 user_metadata를 보지 말 것.
 */
export async function checkIsAdmin(supabase: SupabaseClient): Promise<boolean> {
  const {
    data: { user },
    error,
  } = await supabase.auth.getUser();

  if (error || !user) return false;

  if (user.app_metadata?.role === 'admin') return true;

  const adminEmails = (process.env.ADMIN_EMAILS || '')
    .split(',')
    .map((e) => e.trim().toLowerCase())
    .filter(Boolean);
  return !!user.email && adminEmails.includes(user.email.toLowerCase());
}

/**
 * 서버 컴포넌트용 관리자 확인. React cache로 한 요청 안에서는 한 번만 확인한다.
 * Next.js는 레이아웃과 페이지를 동시에 렌더하므로, 레이아웃의 redirect만 믿지 말고
 * 서비스 키를 쓰는 페이지에서도 이 함수를 먼저 호출해야 한다.
 */
export const isAdminRequest = cache(async (): Promise<boolean> => {
  const supabase = await createClient();
  return checkIsAdmin(supabase);
});
