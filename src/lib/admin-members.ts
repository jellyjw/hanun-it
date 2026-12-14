import { createClient as createSupabaseClient, type SupabaseClient, type User } from '@supabase/supabase-js';

/** 관리자 화면에 보여줄 회원 한 명의 정보 */
export interface Member {
  id: string;
  email: string;
  name: string | null;
  provider: string;
  createdAt: string;
  lastSignInAt: string | null;
  emailConfirmed: boolean;
}

export interface MemberSummary {
  total: number;
  newLast7Days: number;
  newLast30Days: number;
  activeLast7Days: number;
  byProvider: { provider: string; count: number }[];
}

const DAY_MS = 24 * 60 * 60 * 1000;
const PER_PAGE = 1000;
/** 회원 목록을 읽어올 최대 페이지 수(=최대 5,000명). 관리자 화면이 무한정 느려지지 않게 막는다. */
const MAX_PAGES = 5;

/**
 * 서비스 역할 키로 만든 클라이언트. auth.users(회원 목록)는 이 키로만 읽을 수 있다.
 * 반드시 checkIsAdmin()을 통과한 서버 코드에서만 쓸 것.
 */
export function createServiceClient(): SupabaseClient | null {
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!key) return null;
  return createSupabaseClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, key, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}

export function toMember(user: User): Member {
  const meta = user.user_metadata ?? {};
  return {
    id: user.id,
    email: user.email ?? '',
    name: (meta.full_name || meta.name || meta.nickname || null) as string | null,
    provider: (user.app_metadata?.provider as string | undefined) ?? 'email',
    createdAt: user.created_at,
    lastSignInAt: user.last_sign_in_at ?? null,
    emailConfirmed: !!user.email_confirmed_at,
  };
}

/** 가입 회원 전체를 읽는다(최신 가입 순). 관리자 화면에서만 호출된다. */
export async function listAllMembers(service: SupabaseClient): Promise<Member[]> {
  const members: Member[] = [];
  for (let page = 1; page <= MAX_PAGES; page++) {
    const { data, error } = await service.auth.admin.listUsers({ page, perPage: PER_PAGE });
    if (error) throw error;
    members.push(...data.users.map(toMember));
    if (data.users.length < PER_PAGE) break;
  }
  return members.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

export function summarizeMembers(members: Member[], now: Date = new Date()): MemberSummary {
  const t = now.getTime();
  const within = (iso: string | null, days: number) => !!iso && t - new Date(iso).getTime() <= days * DAY_MS;

  const providerCounts: Record<string, number> = {};
  for (const m of members) providerCounts[m.provider] = (providerCounts[m.provider] ?? 0) + 1;

  return {
    total: members.length,
    newLast7Days: members.filter((m) => within(m.createdAt, 7)).length,
    newLast30Days: members.filter((m) => within(m.createdAt, 30)).length,
    activeLast7Days: members.filter((m) => within(m.lastSignInAt, 7)).length,
    byProvider: Object.entries(providerCounts)
      .map(([provider, count]) => ({ provider, count }))
      .sort((a, b) => b.count - a.count),
  };
}

/** 이메일·이름 검색 후 페이지를 자른다. */
export function filterMembers(members: Member[], query: string, page: number, perPage: number) {
  const q = query.trim().toLowerCase();
  const filtered = q
    ? members.filter((m) => m.email.toLowerCase().includes(q) || (m.name ?? '').toLowerCase().includes(q))
    : members;
  const totalPages = Math.max(1, Math.ceil(filtered.length / perPage));
  const current = Math.min(Math.max(1, page), totalPages);
  return {
    items: filtered.slice((current - 1) * perPage, current * perPage),
    total: filtered.length,
    page: current,
    totalPages,
  };
}

export const PROVIDER_LABELS: Record<string, string> = {
  email: '이메일',
  google: 'Google',
  github: 'GitHub',
  kakao: '카카오',
  naver: '네이버',
};
