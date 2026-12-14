import { GoogleGenerativeAI } from '@google/generative-ai';
import { DEFAULT_GEMINI_MODEL, parseRateLimitError } from '@/lib/summarizer/summarizer';
import { MAX_COMMENT_LENGTH, MAX_INTRO_LENGTH } from './index';

/**
 * 한눈 픽 AI 초안. 이번 주 후보 글 중에서 Gemini가 5개를 고르고 여는 글과 추천 이유 초안을 쓴다.
 * 초안은 저장하지 않고 편집 화면에 채워 넣기만 한다. 운영자가 읽고 고친 뒤 공개한다
 * (사람이 검토하지 않은 AI 글을 그대로 공개하면 애드센스가 저가치 자동 생성 콘텐츠로 볼 수 있다).
 */

export interface DraftCandidate {
  id: string;
  title: string;
  source_name: string;
  summary: string;
  view_count: number;
}

export interface PickDraft {
  intro: string;
  items: { article_id: string; comment: string }[];
}

export const DRAFT_PICK_COUNT = 5;

export function buildDraftPrompt(candidates: DraftCandidate[]): string {
  const list = candidates
    .map(
      (c, i) =>
        `[${i + 1}] id=${c.id}\n제목: ${c.title}\n출처: ${c.source_name}\n조회수: ${c.view_count}\n요약: ${c.summary.replace(/\s+/g, ' ').slice(0, 400)}`,
    )
    .join('\n\n');

  return `당신은 개발자 큐레이션 서비스 '한눈IT'의 에디터입니다.
아래는 이번 주에 올라온 국내 기술 블로그 글 후보입니다. 이 중에서 개발자에게 가장 읽을 가치가 있는 글 ${DRAFT_PICK_COUNT}개를 고르고, 다음 JSON 형식으로만 답하세요.

{
  "intro": "이번 주 글들의 흐름을 2-3문장으로 소개하는 여는 글",
  "items": [{ "id": "후보의 id 값 그대로", "comment": "왜 읽을 만한지 2-3문장" }]
}

고르는 기준:
- 실무에 바로 쓸 수 있는 경험담, 장애·성능 개선기, 설계 결정 과정처럼 깊이 있는 글을 우선
- 홍보·채용 공고·행사 안내 위주의 글은 제외
- 주제와 회사가 한쪽으로 몰리지 않게 다양하게

추천 이유(comment) 작성법:
- 요약을 반복하지 말고, 이 글에서 무엇을 얻을 수 있는지와 어떤 개발자에게 도움이 되는지를 구체적으로
- "꼭 읽어보세요", "강력 추천" 같은 과장 표현 없이 담백한 존댓말(~해요체)
- 기술 용어는 원문 표기 유지

후보:
${list}`;
}

/** 모델 응답을 검사해 후보에 있는 id만, 중복 없이 남긴다. */
export function parseDraftResponse(text: string, candidateIds: string[]): PickDraft {
  const raw = text
    .trim()
    .replace(/^```(?:json)?\s*/i, '')
    .replace(/\s*```$/, '');
  let parsed: { intro?: unknown; items?: unknown };
  try {
    parsed = JSON.parse(raw);
  } catch {
    return { intro: '', items: [] };
  }
  const allowed = new Set(candidateIds);
  const seen = new Set<string>();
  const items: PickDraft['items'] = [];
  if (Array.isArray(parsed.items)) {
    for (const item of parsed.items) {
      const id = String((item as { id?: unknown })?.id ?? '').trim();
      const comment = (item as { comment?: unknown })?.comment;
      if (!allowed.has(id) || seen.has(id) || typeof comment !== 'string' || !comment.trim()) continue;
      seen.add(id);
      items.push({ article_id: id, comment: comment.trim().slice(0, MAX_COMMENT_LENGTH) });
    }
  }
  const intro = typeof parsed.intro === 'string' ? parsed.intro.trim().slice(0, MAX_INTRO_LENGTH) : '';
  return { intro, items: items.slice(0, DRAFT_PICK_COUNT) };
}

export async function generatePickDraft(apiKey: string, candidates: DraftCandidate[]): Promise<PickDraft> {
  const genAI = new GoogleGenerativeAI(apiKey);
  const model = genAI.getGenerativeModel({
    model: process.env.GEMINI_MODEL || DEFAULT_GEMINI_MODEL,
    generationConfig: { maxOutputTokens: 4096, temperature: 0.5, responseMimeType: 'application/json' },
  });
  try {
    const result = await model.generateContent(buildDraftPrompt(candidates));
    return parseDraftResponse(
      result.response.text(),
      candidates.map((c) => c.id),
    );
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    const rateLimit = parseRateLimitError(message);
    if (rateLimit) throw rateLimit;
    throw error;
  }
}
