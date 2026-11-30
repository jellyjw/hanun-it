import { type NextRequest } from 'next/server';
import { handleSessionRefresh } from '@/utils/supabase/middleware';

export async function middleware(request: NextRequest) {
  // 인증 쿠키가 있거나 보호 경로일 때만 세션을 갱신한다.
  return await handleSessionRefresh(request);
}

export const config = {
  matcher: [
    '/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)',
  ],
};
