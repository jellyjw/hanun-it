import type { User } from '@supabase/supabase-js';
import { describe, it, expect } from 'vitest';
import { filterMembers, summarizeMembers, toMember, type Member } from '@/lib/admin-members';

const now = new Date('2026-12-10T00:00:00Z');
const daysAgo = (d: number) => new Date(now.getTime() - d * 86400000).toISOString();

function member(partial: Partial<Member>): Member {
  return {
    id: Math.random().toString(),
    email: 'a@test.com',
    name: null,
    provider: 'email',
    createdAt: daysAgo(100),
    lastSignInAt: null,
    emailConfirmed: true,
    ...partial,
  };
}

describe('toMember', () => {
  it('reads name and provider from auth user', () => {
    const m = toMember({
      id: 'u1',
      email: 'x@test.com',
      user_metadata: { full_name: '홍길동' },
      app_metadata: { provider: 'google' },
      created_at: daysAgo(1),
      last_sign_in_at: daysAgo(0),
      email_confirmed_at: daysAgo(1),
    } as unknown as User);
    expect(m).toMatchObject({ id: 'u1', name: '홍길동', provider: 'google', emailConfirmed: true });
  });
});

describe('summarizeMembers', () => {
  it('counts new, active and provider totals', () => {
    const s = summarizeMembers(
      [
        member({ createdAt: daysAgo(2), lastSignInAt: daysAgo(1), provider: 'google' }),
        member({ createdAt: daysAgo(20), lastSignInAt: daysAgo(10), provider: 'google' }),
        member({ createdAt: daysAgo(60) }),
      ],
      now,
    );
    expect(s).toEqual({
      total: 3,
      newLast7Days: 1,
      newLast30Days: 2,
      activeLast7Days: 1,
      byProvider: [
        { provider: 'google', count: 2 },
        { provider: 'email', count: 1 },
      ],
    });
  });
});

describe('filterMembers', () => {
  const list = Array.from({ length: 25 }, (_, i) => member({ email: `user${i}@test.com` }));

  it('paginates', () => {
    const r = filterMembers(list, '', 2, 20);
    expect(r).toMatchObject({ total: 25, page: 2, totalPages: 2 });
    expect(r.items).toHaveLength(5);
  });

  it('searches by email and clamps the page', () => {
    const r = filterMembers(list, 'USER1', 9, 20);
    expect(r.total).toBe(11); // user1, user10..user19
    expect(r.page).toBe(1);
  });
});
