import { NextResponse } from 'next/server';
import { revalidatePath } from 'next/cache';
import { createClient } from '@/utils/supabase/server';
import { checkIsAdmin } from '@/lib/admin';
import { createServiceClient } from '@/lib/admin-members';
import { isMissingTableError } from '@/lib/posts';

/** 관리자면 서비스 키 클라이언트를, 아니면 에러 응답을 돌려준다. */
export async function requireAdminService() {
  const supabase = await createClient();
  if (!(await checkIsAdmin(supabase))) {
    return { error: NextResponse.json({ success: false, error: '권한이 없습니다.' }, { status: 403 }) };
  }
  const service = createServiceClient();
  if (!service) {
    return {
      error: NextResponse.json(
        { success: false, error: '서버에 SUPABASE_SERVICE_ROLE_KEY가 없습니다.' },
        { status: 500 },
      ),
    };
  }
  return { service };
}

/** 테이블이 아직 없을 때(마이그레이션 전) 알아보기 쉬운 메시지 */
export function dbErrorResponse(error: { code?: string; message?: string }, fallback: string) {
  return NextResponse.json(
    {
      success: false,
      error: isMissingTableError(error)
        ? 'posts 테이블이 없습니다. supabase/migrations/20261215_posts.sql을 먼저 실행해 주세요.'
        : fallback,
    },
    { status: 500 },
  );
}

/** 공개 게시판 화면(/board 아래 전체)과 사이트맵 캐시를 바로 갱신한다. */
export function revalidateBoard() {
  revalidatePath('/board', 'layout');
  revalidatePath('/sitemap.xml');
}
