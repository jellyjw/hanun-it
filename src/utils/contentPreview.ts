/**
 * HTML에서 첫 번째 이미지 URL 추출
 */
export function extractFirstImage(html: string): string | null {
  if (!html) return null;

  // img 태그에서 src 추출
  const imgMatch = html.match(/<img[^>]+src=["']([^"']+)["']/i);
  return imgMatch ? imgMatch[1] : null;
}

/**
 * HTML에서 텍스트만 추출하여 미리보기 생성
 * @param html - HTML 콘텐츠
 * @param maxChars - 최대 글자 수 (기본값: 300)
 * @returns 미리보기 텍스트
 */
export function extractTextPreview(html: string, maxChars: number = 300): string {
  if (!html) return '';

  // HTML 태그 제거
  const text = html
    .replace(/<style[^>]*>[\s\S]*?<\/style>/gi, '') // style 태그 제거
    .replace(/<script[^>]*>[\s\S]*?<\/script>/gi, '') // script 태그 제거
    .replace(/<[^>]+>/g, ' ') // 모든 HTML 태그 제거
    .replace(/&nbsp;/g, ' ') // &nbsp; 공백으로 변환
    .replace(/&[a-z]+;/gi, '') // HTML 엔티티 제거
    .replace(/\s+/g, ' ') // 여러 공백을 하나로
    .trim();

  // 최대 글자 수로 자르기
  if (text.length <= maxChars) {
    return text;
  }

  // 문장 단위로 자르기 (마침표, 느낌표, 물음표 기준)
  const truncated = text.substring(0, maxChars);
  const sentences = truncated.split(/([.!?])\s+/);

  // 마지막 불완전한 문장 제거
  if (sentences.length > 1) {
    sentences.pop();
  }

  return sentences.join('').trim() + '...';
}

/**
 * 콘텐츠 미리보기 데이터 추출
 */
export function getContentPreview(html: string) {
  return {
    image: extractFirstImage(html),
    text: extractTextPreview(html, 250), // 약 3-4줄 분량
  };
}

/**
 * 본문 앞부분을 문장 단위로 잘라 짧은 텍스트로 돌려준다.
 * AI 요약이 있는 글에서 원문 맛보기로만 쓴다(요약이 페이지의 중심이 되도록 300자 안팎으로 제한).
 */
export function extractLeadText(html: string, maxChars: number = 300): string {
  const text = extractTextPreview(html, Number.MAX_SAFE_INTEGER);
  if (text.length <= maxChars) return text;

  const slice = text.slice(0, maxChars);
  // 마지막으로 끝난 문장(마침표·물음표·느낌표 또는 '다.' '요.' 뒤 공백)까지만 남긴다.
  const lastEnd = Math.max(slice.lastIndexOf('. '), slice.lastIndexOf('? '), slice.lastIndexOf('! '));
  if (lastEnd >= maxChars * 0.4) return slice.slice(0, lastEnd + 1).trim() + ' …';
  return slice.trim() + '…';
}
