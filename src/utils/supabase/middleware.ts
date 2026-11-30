import { createServerClient } from '@supabase/ssr';
import { NextResponse, type NextRequest } from 'next/server';

/**
 * 로그인 세션 갱신이 반드시 필요한 경로.
 * - /account, /mypage: 로그인 사용자 전용 페이지
 * - /admin, /api/admin: 관리자 가드
 * - /auth: 로그인 콜백/확인 처리
 * - /api/users, /api/notifications: 사용자 세션 기반 API
 * 쿠키가 없는 요청이라도 이 경로들은 기존과 동일하게 updateSession을 거친다.
 */
const SESSION_PATHS = [
  '/account',
  '/mypage',
  '/admin',
  '/auth',
  '/api/users',
  '/api/admin',
  '/api/notifications',
];

function isSessionPath(pathname: string) {
  return SESSION_PATHS.some((path) => pathname === path || pathname.startsWith(`${path}/`));
}

/**
 * 요청 쿠키에 Supabase 인증 쿠키가 실제로 실려 있는지 확인한다.
 * (@supabase/ssr가 저장하는 쿠키는 `sb-<project-ref>-auth-token` 형태이고,
 *  청크로 나뉠 때는 `.0`, `.1` 접미사가 붙는다.)
 */
function hasAuthCookie(request: NextRequest) {
  return request.cookies
    .getAll()
    .some(({ name }) => name.startsWith('sb-') || name.includes('-auth-token'));
}

/**
 * 미들웨어 진입점.
 * 비로그인 방문자·크롤러의 공개 페이지 요청은 Supabase 호출 없이 즉시 통과시켜
 * 매 요청마다 발생하던 auth.getUser() 네트워크 호출(Fluid Active CPU)을 제거한다.
 * 인증 쿠키가 실린 요청이거나 보호 경로일 때만 세션을 갱신한다.
 */
export async function handleSessionRefresh(request: NextRequest) {
  if (!hasAuthCookie(request) && !isSessionPath(request.nextUrl.pathname)) {
    return NextResponse.next();
  }

  return updateSession(request);
}

export async function updateSession(request: NextRequest) {
  let supabaseResponse = NextResponse.next({
    request,
  });

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll();
        },
        setAll(cookiesToSet) {
          cookiesToSet.forEach(({ name, value, options }) => request.cookies.set(name, value));
          supabaseResponse = NextResponse.next({
            request,
          });
          cookiesToSet.forEach(({ name, value, options }) => supabaseResponse.cookies.set(name, value, options));
        },
      },
    },
  );

  // refreshing the auth token
  await supabase.auth.getUser();

  return supabaseResponse;
}
