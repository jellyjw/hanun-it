import { describe, it, expect } from 'vitest';
import { defaultPickTitle, normalizeItems, pickExcerpt, validateForPublish, weekSlug } from '@/lib/picks';
import { classifyFeed } from '@/lib/rss/parser';

describe('weekSlug / defaultPickTitle', () => {
  it('한국 시간 기준 ISO 주차', () => {
    // 2026-12-14(월) 09:00 KST
    expect(weekSlug(new Date('2026-12-14T00:00:00Z'))).toBe('2026-w51');
    // 2026-12-13(일) 23:30 KST는 전 주
    expect(weekSlug(new Date('2026-12-13T14:30:00Z'))).toBe('2026-w50');
    // 연말이 다음 해 1주차가 되는 경우
    expect(weekSlug(new Date('2025-12-29T03:00:00Z'))).toBe('2026-w01');
  });

  it('그 주 월요일 기준 "M월 N째 주"', () => {
    expect(defaultPickTitle(new Date('2026-12-16T03:00:00Z'))).toBe('12월 둘째 주 한눈 픽');
    expect(defaultPickTitle(new Date('2026-12-01T03:00:00Z'))).toBe('11월 다섯째 주 한눈 픽');
  });
});

describe('normalizeItems', () => {
  it('중복과 빈 id를 빼고 최대 10개만 남긴다', () => {
    const items = normalizeItems([
      { article_id: 'a', comment: '  좋아요  ' },
      { article_id: 'a', comment: '중복' },
      { article_id: '', comment: 'x' },
      ...Array.from({ length: 12 }, (_, i) => ({ article_id: `n${i}`, comment: '' })),
    ]);
    expect(items[0]).toEqual({ article_id: 'a', comment: '좋아요' });
    expect(items).toHaveLength(10);
  });
  it('배열이 아니면 빈 배열', () => {
    expect(normalizeItems('x')).toEqual([]);
  });
});

describe('validateForPublish', () => {
  const longComment = '이 글은 대규모 트래픽에서 캐시를 어떻게 나눴는지 잘 보여줍니다.';
  it('글 3개 미만이면 막는다', () => {
    expect(validateForPublish({ title: 't', intro: '', items: [{ article_id: 'a', comment: longComment }] })).toMatch(
      '3개',
    );
  });
  it('추천 이유가 짧은 글이 있으면 막는다', () => {
    const items = ['a', 'b', 'c'].map((id) => ({ article_id: id, comment: id === 'c' ? '짧음' : longComment }));
    expect(validateForPublish({ title: 't', intro: '', items })).toMatch('1개');
  });
  it('조건을 채우면 null', () => {
    const items = ['a', 'b', 'c'].map((id) => ({ article_id: id, comment: longComment }));
    expect(validateForPublish({ title: 't', intro: '', items })).toBeNull();
  });
});

describe('pickExcerpt', () => {
  it('소개글이 없으면 추천 이유로 만든다', () => {
    expect(pickExcerpt({ intro: '', items: [{ article_id: 'a', comment: '추천 이유' }] })).toBe('추천 이유');
  });
});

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

import { parseDraftResponse } from '@/lib/picks/draft';

describe('parseDraftResponse', () => {
  it('후보에 있는 id만, 중복 없이 남긴다', () => {
    const text = JSON.stringify({
      intro: '이번 주는 장애 회고가 많았어요.',
      items: [
        { id: '1', comment: '캐시 장애를 어떻게 좁혀 갔는지 단계별로 보여줘요.' },
        { id: '1', comment: '중복' },
        { id: '999', comment: '후보에 없는 글' },
        { id: '2', comment: '' },
        { id: '3', comment: '배포 파이프라인을 줄인 과정이 구체적이에요.' },
      ],
    });
    expect(parseDraftResponse(text, ['1', '2', '3'])).toEqual({
      intro: '이번 주는 장애 회고가 많았어요.',
      items: [
        { article_id: '1', comment: '캐시 장애를 어떻게 좁혀 갔는지 단계별로 보여줘요.' },
        { article_id: '3', comment: '배포 파이프라인을 줄인 과정이 구체적이에요.' },
      ],
    });
  });

  it('JSON이 아니면 빈 초안', () => {
    expect(parseDraftResponse('죄송합니다', ['1'])).toEqual({ intro: '', items: [] });
  });
});
