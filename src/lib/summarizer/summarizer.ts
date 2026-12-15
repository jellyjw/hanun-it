import { GoogleGenerativeAI } from '@google/generative-ai';
import { getSummaryPrompt } from './prompts';
import { parseSummaryResponse, type SummaryWithInsight } from './insight';

// 무료 티어 기준 Flash-Lite가 Flash보다 분당/일일 한도가 훨씬 넉넉하다(Flash: 5 RPM·20 RPD 수준).
// 필요하면 GEMINI_MODEL 환경 변수로 바꿀 수 있다.
export const DEFAULT_GEMINI_MODEL = 'gemini-3.5-flash-lite';

/** Gemini가 429(쿼터 초과)를 돌려줄 때 던진다. retryAfterMs는 응답의 "retry in Ns" 값. */
export class SummarizerRateLimitError extends Error {
  constructor(
    message: string,
    public readonly retryAfterMs: number | null,
    public readonly isDailyQuota: boolean,
  ) {
    super(message);
    this.name = 'SummarizerRateLimitError';
  }
}

export function parseRateLimitError(message: string): SummarizerRateLimitError | null {
  if (!/429|quota|rate limit/i.test(message)) return null;
  const retry = message.match(/retry in ([\d.]+)s/i);
  const retryAfterMs = retry ? Math.ceil(parseFloat(retry[1]) * 1000) : null;
  const isDailyQuota = /per ?day|PerDay/i.test(message);
  return new SummarizerRateLimitError(message, retryAfterMs, isDailyQuota);
}

export class ArticleSummarizer {
  private genAI: GoogleGenerativeAI;
  private modelName: string;

  constructor(apiKey: string, modelName: string = process.env.GEMINI_MODEL || DEFAULT_GEMINI_MODEL) {
    if (!apiKey) {
      throw new Error('Gemini API key is required');
    }
    this.genAI = new GoogleGenerativeAI(apiKey);
    this.modelName = modelName;
  }

  private preprocessContent(content: string): string {
    let processed = content.replace(/```[\s\S]*?```/g, '[코드 블록]');
    processed = processed.replace(/<[^>]+>/g, ' ');
    processed = processed.replace(/\s+/g, ' ').trim();
    const words = processed.split(' ');
    if (words.length > 4000) {
      processed = words.slice(0, 4000).join(' ') + '...';
    }
    return processed;
  }

  /**
   * 요약과 한눈 해설을 함께 만든다. 내용이 너무 짧거나 모델이 빈 응답을 주면 summary가 ''이고,
   * 쿼터 초과(429)면 SummarizerRateLimitError를 던진다. 해설 형식이 틀리면 insight만 null이 된다.
   */
  async summarizeWithInsight(content: string, title: string): Promise<SummaryWithInsight> {
    const processedContent = this.preprocessContent(content);
    const empty: SummaryWithInsight = { summary: '', insight: null };

    if (processedContent.length < 100) {
      console.warn(`[Summarizer] Content too short to summarize: "${title}"`);
      return empty;
    }

    try {
      const model = this.genAI.getGenerativeModel({
        model: this.modelName,
        generationConfig: {
          maxOutputTokens: 2048,
          temperature: 0.3,
          responseMimeType: 'application/json',
        },
        systemInstruction:
          '당신은 기술 아티클을 명확하고 간결하게 요약하는 전문가입니다. 요약은 항상 3-4문장으로 핵심만 담고, 요청한 JSON 형식으로만 답합니다.',
      });

      const result = await model.generateContent(getSummaryPrompt(processedContent, title));
      const parsed = parseSummaryResponse(result.response.text());

      return parsed.summary.length < 50 ? empty : parsed;
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      const rateLimit = parseRateLimitError(message);
      if (rateLimit) throw rateLimit;
      console.error('Gemini summarization error:', message);
      return empty;
    }
  }

  /** 요약 문장만 필요할 때 */
  async summarizeArticle(content: string, title: string): Promise<string> {
    return (await this.summarizeWithInsight(content, title)).summary;
  }
}
