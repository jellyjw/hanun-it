import { describe, it, expect } from 'vitest';
import { estimateReadingMinutes, normalizeInsight, parseSummaryResponse } from '@/lib/summarizer/insight';

describe('parseSummaryResponse', () => {
  it('JSON 응답에서 요약과 해설을 읽는다', () => {
    const text = JSON.stringify({
      summary: '카프카 컨슈머 지연을 줄인 경험을 정리했다. 파티션 재조정 비용을 줄였다.',
      keywords: ['Kafka', 'Consumer Lag', 'Kafka', ''],
      level: '중급',
      audience: '스트리밍 파이프라인을 운영하는 백엔드 개발자',
    });
    const { summary, insight } = parseSummaryResponse(text);
    expect(summary).toContain('카프카');
    expect(insight).toEqual({
      keywords: ['Kafka', 'Consumer Lag'],
      level: '중급',
      audience: '스트리밍 파이프라인을 운영하는 백엔드 개발자',
    });
  });

  it('코드펜스로 감싼 JSON도 읽는다', () => {
    const text =
      '```json\n{"summary":"요약입니다.","keywords":["React"],"level":"입문","audience":"프론트엔드 입문자"}\n```';
    expect(parseSummaryResponse(text).insight?.level).toBe('입문');
  });

  it('JSON이 아니면 요약 문장으로만 쓴다', () => {
    expect(parseSummaryResponse('그냥 요약 문장입니다.')).toEqual({ summary: '그냥 요약 문장입니다.', insight: null });
  });

  it('난이도가 정해진 값이 아니면 해설을 버린다', () => {
    expect(normalizeInsight({ keywords: ['A'], level: 'expert', audience: '누구나' })).toBeNull();
  });
});

describe('estimateReadingMinutes', () => {
  it('짧은 글은 null', () => {
    expect(estimateReadingMinutes('<p>짧다</p>')).toBeNull();
  });
  it('한글 약 500자당 1분', () => {
    expect(estimateReadingMinutes(`<p>${'가나다라마 '.repeat(500)}</p>`)).toBe(5);
  });
});
