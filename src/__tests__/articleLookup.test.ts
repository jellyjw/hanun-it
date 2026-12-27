import { describe, expect, it } from 'vitest';
import { findLookupFailure } from '@/utils/articleLookup';

const ok = (error: { code?: string; message: string } | null) => ({ status: 'fulfilled' as const, value: { error } });

describe('findLookupFailure', () => {
  it('행이 없거나 id 형식이 잘못된 경우는 실패가 아니라 없는 기사로 본다', () => {
    const noRow = ok({ code: 'PGRST116', message: 'no rows' });
    const badId = ok({ code: '22P02', message: 'invalid input syntax for type uuid' });
    expect(findLookupFailure([noRow, badId])).toBeNull();
  });

  it('한 테이블이라도 DB 오류·네트워크 오류면 실패로 본다', () => {
    const noRow = ok({ code: 'PGRST116', message: 'no rows' });
    expect(findLookupFailure([noRow, ok({ code: '57014', message: 'statement timeout' })])).toBe('statement timeout');
    expect(findLookupFailure([ok({ code: '', message: 'fetch failed' }), noRow])).toBe('fetch failed');
    expect(findLookupFailure([{ status: 'rejected', reason: 'boom' }, noRow])).toBe('boom');
  });
});
