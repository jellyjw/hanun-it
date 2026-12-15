import { describe, it, expect, vi } from 'vitest';
import { parseRateLimitError, SummarizerRateLimitError, type ArticleSummarizer } from '@/lib/summarizer/summarizer';
import { fallbackSummary, summarizePendingArticles } from '@/lib/summarizer/pendingSummaries';

// 실제 Vercel 로그에 찍힌 429 메시지 형태
const PER_MINUTE_429 =
  '[GoogleGenerativeAI Error]: Error fetching from https://generativelanguage.googleapis.com/v1beta/models/gemini-3.5-flash:generateContent: [429 Too Many Requests] You exceeded your current quota. * Quota exceeded for metric: generativelanguage.googleapis.com/generate_content_free_tier_requests, limit: 5, model: gemini-3.6-flash, description: Generate content requests per minute limit exceeded on Free Tier. Please retry in 27.314751461s.';
const PER_DAY_429 =
  '[429 Too Many Requests] Quota exceeded for metric: generate_content_free_tier_requests, limit: 500, description: Generate content requests per day limit exceeded on Free Tier. Please retry in 3600s.';

describe('parseRateLimitError', () => {
  it('per-minute 429에서 재시도 시간을 읽는다', () => {
    const err = parseRateLimitError(PER_MINUTE_429);
    expect(err).toBeInstanceOf(SummarizerRateLimitError);
    expect(err?.retryAfterMs).toBe(27315);
    expect(err?.isDailyQuota).toBe(false);
  });

  it('일일 한도 초과를 구분한다', () => {
    expect(parseRateLimitError(PER_DAY_429)?.isDailyQuota).toBe(true);
  });

  it('다른 오류는 null', () => {
    expect(parseRateLimitError('[400 Bad Request] invalid argument')).toBeNull();
  });
});

function fakeSupabase(rows: { id: string; title: string; content: string; description: string }[]) {
  const updates: { id: string; summary: string }[] = [];
  const notFilters: unknown[][] = [];
  const query: any = {
    select: () => query,
    eq: () => query,
    or: () => query,
    not: (...args: unknown[]) => {
      notFilters.push(args);
      return query;
    },
    order: () => query,
    limit: () => Promise.resolve({ data: rows, error: null }),
  };
  const client: any = {
    from: () => ({
      ...query,
      update: (values: { summary: string }) => ({
        eq: (_col: string, id: string) => {
          updates.push({ id, summary: values.summary });
          return Promise.resolve({ error: null });
        },
      }),
    }),
  };
  return { client, updates, notFilters };
}

const rows = [
  { id: 'a', title: 'A', content: 'x'.repeat(200), description: 'A 발췌' },
  { id: 'b', title: 'B', content: 'x'.repeat(200), description: 'B 발췌' },
  { id: 'c', title: 'C', content: 'x'.repeat(200), description: 'C 발췌' },
];

describe('summarizePendingArticles', () => {
  it('순서대로 요약하고 저장하며, 요약 실패 기사는 발췌로 채운다', async () => {
    const { client, updates } = fakeSupabase(rows);
    const summarize = vi
      .fn()
      .mockResolvedValueOnce({ summary: 'A 요약', insight: null })
      .mockResolvedValueOnce({ summary: '', insight: null })
      .mockResolvedValueOnce({ summary: 'C 요약', insight: null });
    const onSummarized = vi.fn();

    const result = await summarizePendingArticles(
      client,
      { summarizeWithInsight: summarize } as unknown as ArticleSummarizer,
      { intervalMs: 0, onSummarized },
    );

    expect(result).toEqual({ summarized: 2, fallback: 1, stoppedBy: 'done' });
    expect(updates).toEqual([
      { id: 'a', summary: 'A 요약' },
      { id: 'b', summary: 'B 발췌' },
      { id: 'c', summary: 'C 요약' },
    ]);
    expect(onSummarized.mock.calls.map((c) => c[0])).toEqual(['a', 'c']);
  });

  it('일일 한도에 걸리면 나머지는 다음 실행으로 남긴다', async () => {
    const { client, updates } = fakeSupabase(rows);
    const summarize = vi
      .fn()
      .mockResolvedValueOnce({ summary: 'A 요약', insight: null })
      .mockRejectedValueOnce(parseRateLimitError(PER_DAY_429));

    const result = await summarizePendingArticles(
      client,
      { summarizeWithInsight: summarize } as unknown as ArticleSummarizer,
      { intervalMs: 0 },
    );

    expect(result.stoppedBy).toBe('daily_quota');
    expect(updates).toEqual([{ id: 'a', summary: 'A 요약' }]);
    expect(summarize).toHaveBeenCalledTimes(2);
  });

  it('분당 한도에 걸리면 안내된 시간만큼 기다린 뒤 같은 기사를 다시 시도한다', async () => {
    vi.useFakeTimers();
    const { client, updates } = fakeSupabase(rows.slice(0, 1));
    const summarize = vi
      .fn()
      .mockRejectedValueOnce(parseRateLimitError(PER_MINUTE_429))
      .mockResolvedValueOnce({ summary: 'A 요약', insight: null });

    const promise = summarizePendingArticles(
      client,
      { summarizeWithInsight: summarize } as unknown as ArticleSummarizer,
      {
        intervalMs: 0,
      },
    );
    await vi.runAllTimersAsync();
    const result = await promise;
    vi.useRealTimers();

    expect(result).toEqual({ summarized: 1, fallback: 0, stoppedBy: 'done' });
    expect(updates).toEqual([{ id: 'a', summary: 'A 요약' }]);
  });

  it('GeekNews와 수집 중단 출처는 대기열에서 뺀다', async () => {
    const { client, notFilters } = fakeSupabase([]);
    await summarizePendingArticles(client, { summarizeWithInsight: vi.fn() } as unknown as ArticleSummarizer, {
      intervalMs: 0,
    });
    const sourceFilter = notFilters.find(([col]) => col === 'source_name');
    expect(sourceFilter?.[1]).toBe('in');
    expect(String(sourceFilter?.[2])).toContain('"GeekNews"');
  });

  it('발췌가 없는 기사도 본문 앞부분으로 채워 대기열에 남지 않게 한다', async () => {
    const { client, updates } = fakeSupabase([
      { id: 'd', title: 'D', content: '<p>본문 <b>앞부분</b></p>', description: '' },
    ]);
    const summarize = vi.fn().mockResolvedValueOnce({ summary: '', insight: null });
    await summarizePendingArticles(client, { summarizeWithInsight: summarize } as unknown as ArticleSummarizer, {
      intervalMs: 0,
    });
    expect(updates).toEqual([{ id: 'd', summary: '본문 앞부분' }]);
  });
});

describe('fallbackSummary', () => {
  it('발췌 → 본문 → 제목 순으로 쓴다', () => {
    expect(fallbackSummary({ title: 'T', content: '<p>c</p>', description: ' d ' })).toBe('d');
    expect(fallbackSummary({ title: 'T', content: '<p>c</p>', description: null })).toBe('c');
    expect(fallbackSummary({ title: 'T', content: '', description: '' })).toBe('T');
  });
});
