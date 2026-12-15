/**
 * 요약과 '한눈 해설'(키워드·난이도·추천 대상)을 한 번의 호출로 JSON으로 받는다.
 * 무료 티어 요청 수 한도가 빡빡해서 해설을 따로 부르지 않는다.
 * 한눈IT는 한국어 사이트라 원문이 영어여도 한국어로 쓴다.
 */
export const SUMMARY_PROMPT = `당신은 IT 개발자를 위한 기술 아티클 큐레이터입니다.
아래 아티클을 읽고 다음 JSON 형식으로만 답하세요.

{
  "summary": "핵심을 3-4문장으로 요약한 한국어 문단",
  "keywords": ["핵심 기술 키워드 3-5개"],
  "level": "입문" | "중급" | "고급",
  "audience": "이 글을 특히 읽으면 좋은 사람을 한 문장으로 (예: 대규모 트래픽에서 캐시 전략을 고민하는 백엔드 개발자)"
}

요구사항:
- summary: 핵심 주제와 주요 기술 포인트, 실용적인 takeaway를 포함하고 마케팅 문구나 과장은 빼기
- 기술 용어(제품명, 라이브러리명 등)는 원문 표기를 유지
- keywords: 글에 실제로 나오는 기술·개념 위주, 회사명이나 "개발" 같은 일반어는 제외
- level: 사전 지식이 거의 필요 없으면 입문, 실무 경험이 필요하면 중급, 깊은 전문 지식이 필요하면 고급
- 원문이 영어여도 한국어로 작성

제목: {title}

내용:
{content}`;

export function getSummaryPrompt(content: string, title: string): string {
  return SUMMARY_PROMPT.replace('{title}', title).replace('{content}', content);
}
