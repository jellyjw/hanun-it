import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@/utils/supabase/server';
import { checkIsAdmin } from '@/lib/admin';
import { createServiceClient } from '@/lib/admin-members';
import { DELETE_CONFIRM_PHRASE, deleteAccount } from '@/lib/account-deletion';

export const dynamic = 'force-dynamic';

// DELETE - 회원 탈퇴
export async function DELETE(request: NextRequest) {
  try {
    const supabase = await createClient(request);
    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();

    if (authError || !user) {
      return NextResponse.json({ success: false, error: '로그인이 필요합니다.' }, { status: 401 });
    }

    const body = await request.json().catch(() => ({}));
    const confirmation = typeof body?.confirmation === 'string' ? body.confirmation.trim() : '';
    const expected = user.email ? user.email.toLowerCase() : DELETE_CONFIRM_PHRASE;
    if ((user.email ? confirmation.toLowerCase() : confirmation) !== expected) {
      return NextResponse.json({ success: false, error: '확인 문구가 일치하지 않습니다.' }, { status: 400 });
    }

    // 관리자 계정은 실수로 지우면 /admin에 들어갈 사람이 없어지므로 여기서는 막는다.
    if (await checkIsAdmin(supabase)) {
      return NextResponse.json(
        { success: false, error: '관리자 계정은 마이페이지에서 탈퇴할 수 없습니다.' },
        { status: 403 },
      );
    }

    const service = createServiceClient();
    if (!service) {
      console.error('회원 탈퇴: SUPABASE_SERVICE_ROLE_KEY가 설정되지 않음');
      return NextResponse.json(
        { success: false, error: '지금은 탈퇴를 처리할 수 없습니다. 잠시 후 다시 시도해주세요.' },
        { status: 503 },
      );
    }

    await deleteAccount(service, user.id);

    // 지워진 계정의 세션 쿠키 정리(서버 쪽). 실패해도 계정은 이미 삭제됨.
    await supabase.auth.signOut().catch(() => undefined);

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('회원 탈퇴 오류:', error);
    return NextResponse.json(
      { success: false, error: '탈퇴 처리 중 오류가 발생했습니다. 잠시 후 다시 시도해주세요.' },
      { status: 500 },
    );
  }
}
