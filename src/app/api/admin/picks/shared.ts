import { NextResponse } from 'next/server';
import { revalidatePath } from 'next/cache';
import { createClient } from '@/utils/supabase/server';
import { checkIsAdmin } from '@/lib/admin';
import { createServiceClient } from '@/lib/admin-members';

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
  const missingTable = error.code === '42P01' || error.code === 'PGRST205' || /weekly_picks/.test(error.message ?? '');
  return NextResponse.json(
    {
      success: false,
      error: missingTable
        ? 'weekly_picks 테이블이 없습니다. supabase/migrations/20261214_weekly_picks.sql을 먼저 실행해 주세요.'
        : fallback,
    },
    { status: 500 },
  );
}

export function revalidatePicks(slug?: string) {
  revalidatePath('/picks');
  if (slug) revalidatePath(`/picks/${slug}`);
  revalidatePath('/sitemap.xml');
}
