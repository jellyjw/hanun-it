import type { SupabaseClient } from '@supabase/supabase-js';

/** 이메일이 없는 계정(일부 소셜 로그인)이 입력할 확인 문구 */
export const DELETE_CONFIRM_PHRASE = '탈퇴합니다';

/**
 * 탈퇴 시 지우는 사용자 데이터 테이블(user_id 기준).
 * 일부 테이블은 auth.users에 ON DELETE CASCADE가 걸려 있지만, 대시보드에서 만든 테이블
 * (comments, article_likes 등)은 FK 설정을 확신할 수 없어 계정 삭제 전에 직접 지운다.
 * 댓글은 작성 당시 이메일·이름 스냅샷을 담고 있어 개인정보로 보고 함께 삭제한다.
 */
export const USER_DATA_TABLES = [
  'comments',
  'it_news_comments',
  'article_likes',
  'article_views',
  'user_reading_history',
  'newsletter_subscriptions',
  'notifications',
  'notification_subscriptions',
  'user_preferences',
] as const;

/** 테이블이 없을 때 PostgREST/Postgres가 돌려주는 코드. 없는 테이블은 건너뛴다. */
const MISSING_TABLE_CODES = new Set(['42P01', 'PGRST205', 'PGRST204']);

/**
 * 회원의 데이터와 계정을 지운다. 반드시 본인 확인을 마친 서버 코드에서
 * 서비스 키 클라이언트로만 호출할 것.
 */
export async function deleteAccount(service: SupabaseClient, userId: string): Promise<void> {
  for (const table of USER_DATA_TABLES) {
    const { error } = await service.from(table).delete().eq('user_id', userId);
    if (error && !MISSING_TABLE_CODES.has(error.code ?? '')) {
      throw new Error(`${table} 삭제 실패: ${error.message}`);
    }
  }

  // 프로필 이미지(avatars 버킷, 파일명이 `${userId}-...`). 실패해도 탈퇴는 진행한다.
  try {
    const { data: files } = await service.storage.from('avatars').list('', { search: userId, limit: 100 });
    const paths = (files ?? []).map((f) => f.name).filter((name) => name.startsWith(`${userId}-`));
    if (paths.length > 0) await service.storage.from('avatars').remove(paths);
  } catch (e) {
    console.error('프로필 이미지 삭제 실패:', e);
  }

  // 계정 완전 삭제(소프트 삭제 아님). 같은 이메일로 다시 가입할 수 있다.
  const { error } = await service.auth.admin.deleteUser(userId);
  if (error) throw new Error(`계정 삭제 실패: ${error.message}`);
}
