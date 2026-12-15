/**
 * '한눈 해설': AI 요약과 같은 Gemini 호출 한 번으로 함께 만드는 부가 정보.
 * 기사 상세에서 요약 위에 키워드·난이도·추천 대상을 보여줘 페이지마다 한눈IT만의 정보를 늘린다.
 * DB에는 articles.insight(jsonb)로 저장한다(supabase/migrations/20261214_article_insight.sql).
 */

export const INSIGHT_LEVELS = ['입문', '중급', '고급'] as const;
export type InsightLevel = (typeof INSIGHT_LEVELS)[number];

export interface ArticleInsight {
  /** 핵심 기술 키워드 3~5개 */
  keywords: string[];
  level: InsightLevel;
  /** 이런 분께 추천 (한 문장) */
  audience: string;
}

export interface SummaryWithInsight {
  summary: string;
  insight: ArticleInsight | null;
}

const MAX_KEYWORDS = 5;

function cleanText(value: unknown, max: number): string {
  return typeof value === 'string' ? value.replace(/\s+/g, ' ').trim().slice(0, max) : '';
}

/** 모델 응답(JSON 문자열, 코드펜스가 섞여도 됨)을 검사해 쓸 수 있는 값만 남긴다. */
export function parseSummaryResponse(text: string): SummaryWithInsight {
  const raw = text
    .trim()
    .replace(/^```(?:json)?\s*/i, '')
    .replace(/\s*```$/, '');
  let parsed: Record<string, unknown>;
  try {
    parsed = JSON.parse(raw);
  } catch {
    // JSON이 아니면 예전처럼 요약 문장으로만 쓴다.
    return { summary: text.trim(), insight: null };
  }

  const summary = Array.isArray(parsed.summary)
    ? parsed.summary
        .map((s) => cleanText(s, 400))
        .filter(Boolean)
        .join('\n')
    : typeof parsed.summary === 'string'
      ? parsed.summary.trim()
      : '';
  return { summary, insight: normalizeInsight(parsed) };
}

/** DB에서 읽은 값이나 모델 응답을 ArticleInsight로 맞춘다. 형식이 틀리면 null. */
export function normalizeInsight(value: unknown): ArticleInsight | null {
  if (!value || typeof value !== 'object') return null;
  const v = value as Record<string, unknown>;

  const keywords = Array.isArray(v.keywords)
    ? [...new Set(v.keywords.map((k) => cleanText(k, 30)).filter(Boolean))].slice(0, MAX_KEYWORDS)
    : [];
  const level = INSIGHT_LEVELS.find((l) => l === cleanText(v.level, 10));
  const audience = cleanText(v.audience, 120);

  if (keywords.length === 0 || !level || !audience) return null;
  return { keywords, level, audience };
}

/** 본문 HTML/마크다운으로 대략적인 읽는 시간(분). 한글은 분당 약 500자, 영문은 분당 약 220단어. */
export function estimateReadingMinutes(content: string | null | undefined): number | null {
  if (!content) return null;
  const text = content
    .replace(/```[\s\S]*?```/g, ' ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  if (text.length < 200) return null;
  const hangul = (text.match(/[가-힣]/g) ?? []).length;
  const minutes = hangul > text.length * 0.2 ? text.replace(/\s/g, '').length / 500 : text.split(' ').length / 220;
  return Math.max(1, Math.round(minutes));
}
