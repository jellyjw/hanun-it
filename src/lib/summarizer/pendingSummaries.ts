import type { SupabaseClient } from '@supabase/supabase-js';
import { ArticleSummarizer, SummarizerRateLimitError } from './summarizer';
import { EXCLUDED_SOURCE_NAMES, SECONDHAND_SUMMARY_SOURCE_NAMES } from '@/utils/articleQuality';

/**
 * AI 요약 대상에서 빼는 출처. GeekNews는 하루 수십 건씩 들어오는데 요약 영역을 보여주지 않고(PR #51),
 * 수집을 멈춘 출처는 화면에 나오지 않는다. 이들이 최신순 대기열 앞자리를 차지해 토스·카카오 같은
 * 블로그 글이 매일 20건 한도 밖으로 밀려 요약되지 않았다.
 */
const NON_AI_SUMMARY_SOURCES_FILTER = `(${[...SECONDHAND_SUMMARY_SOURCE_NAMES, ...EXCLUDED_SOURCE_NAMES]
  .map((n) => `"${n}"`)
  .join(',')})`;

const FALLBACK_LENGTH = 300;

/** 요약에 실패한 기사에 넣을 값. 비워 두면 같은 기사가 매 실행 대기열 맨 앞에 남는다. */
export function fallbackSummary(article: Pick<PendingArticle, 'title' | 'content' | 'description'>): string {
  const description = (article.description ?? '').trim();
  if (description) return description.slice(0, FALLBACK_LENGTH);
  const text = (article.content ?? '')
    .replace(/<[^>]+>/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  if (text) return text.slice(0, FALLBACK_LENGTH);
  return (article.title ?? '').trim();
}

interface PendingArticle {
  id: string;
  title: string;
  content: string | null;
  description: string | null;
}

export interface SummarizePendingOptions {
  /** 한 번 실행에서 요약할 최대 개수 */
  limit?: number;
  /** 요청 간 최소 간격. 무료 티어 분당 한도(Flash-Lite 15 RPM)를 넘지 않게 둔다. */
  intervalMs?: number;
  /** 전체 실행 시간 상한 */
  budgetMs?: number;
  /** 요약이 저장된 뒤 호출 (상세 페이지 ISR 무효화 등) */
  onSummarized?: (articleId: string) => void;
}

export interface SummarizePendingResult {
  summarized: number;
  fallback: number;
  stoppedBy: 'done' | 'daily_quota' | 'rate_limit' | 'budget' | 'error';
}

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

/**
 * 요약이 비어 있는 국내 아티클을 최신순으로 하나씩 요약한다.
 *
 * RSS 수집 중에 기사마다 동시에 Gemini를 부르면 무료 티어 분당 한도에 바로 걸려
 * 전부 실패하고, 실패한 기사는 다음 수집에서 다시 처리되지 않았다.
 * 여기서는 요청을 순서대로 간격을 두고 보내고, 남은 건 다음 실행이 이어서 처리한다.
 * 대기 시간은 Vercel Active CPU로 잡히지 않으므로 CPU 비용은 거의 없다.
 */
export async function summarizePendingArticles(
  supabase: SupabaseClient,
  summarizer: ArticleSummarizer,
  { limit = 20, intervalMs = 4500, budgetMs = 90_000, onSummarized }: SummarizePendingOptions = {},
): Promise<SummarizePendingResult> {
  const startedAt = Date.now();
  const result: SummarizePendingResult = { summarized: 0, fallback: 0, stoppedBy: 'done' };

  const { data, error } = await supabase
    .from('articles')
    .select('id, title, content, description')
    .eq('is_domestic', true)
    .not('source_name', 'in', NON_AI_SUMMARY_SOURCES_FILTER)
    .or('summary.is.null,summary.eq.')
    .not('content', 'is', null)
    .order('pub_date', { ascending: false })
    .limit(limit);

  if (error) {
    console.error('[Summarizer] 요약 대기 아티클 조회 실패:', error);
    result.stoppedBy = 'error';
    return result;
  }

  const pending = (data ?? []) as PendingArticle[];
  let rateLimitRetried = false;

  for (let i = 0; i < pending.length; i++) {
    const article = pending[i];
    if (Date.now() - startedAt > budgetMs) {
      result.stoppedBy = 'budget';
      break;
    }

    const requestStartedAt = Date.now();
    let summary = '';
    try {
      summary = await summarizer.summarizeArticle(article.content ?? '', article.title);
    } catch (err) {
      if (!(err instanceof SummarizerRateLimitError)) throw err;
      const retryWait = Math.min(err.retryAfterMs ?? 60_000, 65_000);
      const outOfBudget = Date.now() - startedAt + retryWait > budgetMs;
      if (err.isDailyQuota || rateLimitRetried || outOfBudget) {
        console.warn(`[Summarizer] 쿼터 초과로 중단 (${result.summarized}개 처리): ${err.message.slice(0, 200)}`);
        result.stoppedBy = err.isDailyQuota ? 'daily_quota' : 'rate_limit';
        break;
      }
      // 분당 한도: 안내된 시간만큼 한 번 기다렸다가 같은 기사를 다시 시도한다.
      rateLimitRetried = true;
      await sleep(retryWait);
      i--;
      continue;
    }

    let saved = summary;
    if (!saved) {
      // 모델이 요약을 못 만든 기사는 RSS 발췌(없으면 본문 앞부분, 제목)로 채워 매 실행마다 다시 시도하지 않게 한다.
      saved = fallbackSummary(article);
      if (saved) result.fallback++;
    }

    if (saved) {
      const { error: updateError } = await supabase.from('articles').update({ summary: saved }).eq('id', article.id);
      if (updateError) {
        console.error(`[Summarizer] 요약 저장 실패 (${article.id}):`, updateError);
      } else if (summary) {
        result.summarized++;
        onSummarized?.(article.id);
      }
    }

    const wait = intervalMs - (Date.now() - requestStartedAt);
    if (wait > 0 && i < pending.length - 1) await sleep(wait);
  }

  console.log(
    `[Summarizer] 요약 ${result.summarized}개, 발췌 대체 ${result.fallback}개 (대기 ${pending.length}개, 종료: ${result.stoppedBy})`,
  );
  return result;
}
