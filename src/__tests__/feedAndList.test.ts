import { describe, it, expect } from 'vitest';
import { classifyFeed } from '@/lib/rss/parser';
import { interleave, mixedSlices } from '@/app/articles/mixedList';

describe('classifyFeed', () => {
  const now = new Date('2026-12-14T00:00:00Z');
  it('최근 글이 있으면 ok', () => {
    expect(classifyFeed(['2026-12-01T00:00:00Z', '2026-10-01T00:00:00Z'], now)).toEqual({
      status: 'ok',
      latestPubDate: '2026-12-01T00:00:00.000Z',
    });
  });
  it('180일 넘게 멈췄으면 stale', () => {
    expect(classifyFeed(['2025-01-01T00:00:00Z'], now).status).toBe('stale');
  });
  it('글이 없으면 empty', () => {
    expect(classifyFeed([], now).status).toBe('empty');
  });
});

describe('mixedSlices', () => {
  it('페이지마다 대량 출처는 3개, 나머지는 일반 글', () => {
    expect(mixedSlices(1, 21, 100, 1000)).toEqual({ mainOffset: 0, mainTake: 18, extraOffset: 0, extraTake: 3 });
    expect(mixedSlices(2, 21, 100, 1000)).toEqual({ mainOffset: 18, mainTake: 18, extraOffset: 3, extraTake: 3 });
  });

  it('일반 글이 바닥나면 대량 출처로 채우고, 겹치거나 빠지는 글이 없다', () => {
    const main = 40;
    const extra = 100;
    const seenMain = new Set<number>();
    const seenExtra = new Set<number>();
    for (let page = 1; page <= Math.ceil((main + extra) / 21); page++) {
      const s = mixedSlices(page, 21, main, extra);
      for (let i = 0; i < s.mainTake; i++) seenMain.add(s.mainOffset + i);
      for (let i = 0; i < s.extraTake; i++) seenExtra.add(s.extraOffset + i);
      expect(s.mainTake + s.extraTake).toBe(Math.min(21, main + extra - (page - 1) * 21));
    }
    expect(seenMain.size).toBe(main);
    expect(seenExtra.size).toBe(extra);
  });

  it('대량 출처가 적으면 있는 만큼만', () => {
    expect(mixedSlices(1, 21, 100, 1)).toEqual({ mainOffset: 0, mainTake: 20, extraOffset: 0, extraTake: 1 });
  });
});

describe('interleave', () => {
  it('extra를 중간중간 끼운다', () => {
    const result = interleave(['a', 'b', 'c', 'd', 'e', 'f'], ['X', 'Y']);
    expect(result).toHaveLength(8);
    expect(result[0]).toBe('a');
    expect(result.filter((x) => x === 'X' || x === 'Y')).toEqual(['X', 'Y']);
    expect(result.indexOf('Y') - result.indexOf('X')).toBeGreaterThan(1);
  });
});
