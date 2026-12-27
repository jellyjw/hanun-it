import { describe, expect, it } from 'vitest';
import {
  PUBLIC_CONTENT_MAX_HTML,
  SUMMARY_PAGE_PREVIEW_CHARS,
  clipRawContent,
  toPublicArticle,
  truncateHtml,
} from '@/utils/publicArticle';
import { MAX_SOURCE_EXCERPT_LENGTH, publicDescription } from '@/utils/articleQuality';

describe('truncateHtml', () => {
  it('짧은 HTML은 그대로 둔다', () => {
    expect(truncateHtml('<p>안녕</p>', 100)).toBe('<p>안녕</p>');
  });

  it('태그가 시작되는 지점에서 자른다', () => {
    const html = '<p>첫 문단</p><p>둘째 문단</p><p>셋째 문단</p>';
    const cut = truncateHtml(html, 25);
    expect(cut.length).toBeLessThanOrEqual(25);
    expect(html.startsWith(cut)).toBe(true);
    expect(html[cut.length]).toBe('<');
  });
});

describe('clipRawContent', () => {
  it('처리 상한보다 짧은 원문은 그대로 둔다', () => {
    expect(clipRawContent('<p>안녕</p>', 100)).toBe('<p>안녕</p>');
  });

  it('태그 중간이 아니라 > 뒤에서 자른다', () => {
    const html = '<p>첫 문단</p><p>둘째 문단</p><p>셋째 문단</p>';
    const clipped = clipRawContent(html, 25);
    expect(clipped.length).toBeLessThanOrEqual(25);
    expect(html.startsWith(clipped)).toBe(true);
    expect(clipped.endsWith('>')).toBe(true);
  });
});

describe('toPublicArticle', () => {
  it('원문 전체 대신 앞부분만 보내고 읽는 시간은 원문 전체로 계산한다', () => {
    const paragraph = `<p>${'가'.repeat(400)}</p>`;
    const content = paragraph.repeat(20); // 공백 제외 8000자 = 약 16분
    const result = toPublicArticle({ id: '1', content });
    expect(result.content!.length).toBeLessThanOrEqual(PUBLIC_CONTENT_MAX_HTML);
    expect(result.content!.length).toBeLessThan(content.length);
    expect(result.reading_minutes).toBe(16);
  });

  it('아주 긴 원문은 앞부분만 정제하고도 내보내는 HTML 상한을 지킨다', () => {
    const content = `<p>${'가'.repeat(400)}</p>`.repeat(100);
    const result = toPublicArticle({ id: '1', content });
    expect(result.content!.length).toBeLessThanOrEqual(PUBLIC_CONTENT_MAX_HTML);
    expect(result.content!.length).toBeGreaterThan(1000);
    expect(result.reading_minutes).toBe(80);
  });

  it.each([
    ['style', `<style>${'.a{color:red}\n'.repeat(1200)}</style>`],
    ['svg', `<svg>${'<path d="M0 0 L1 1"/>'.repeat(900)}</svg>`],
  ])('원문이 긴 %s 태그로 시작해도 본문 미리보기가 남는다', (_, prefix) => {
    const body = '<p>본문 문장입니다. 충분히 길게 씁니다.</p>'.repeat(400);
    const result = toPublicArticle({ id: '1', content: prefix + body });
    expect(result.content).toContain('본문 문장입니다.');
    expect(result.content!.length).toBeGreaterThan(1000);
    expect(result.content!.length).toBeLessThanOrEqual(PUBLIC_CONTENT_MAX_HTML);
  });

  it('AI 요약이 있는 글은 본문 HTML 대신 200자 안팎의 앞부분 텍스트만 보낸다', () => {
    const content = `<p>${'첫 문장입니다. '.repeat(100)}</p>`;
    const result = toPublicArticle({
      id: '1',
      content,
      title: '제목',
      description: '설명',
      summary: '한눈IT가 만든 요약입니다. 이 글은 로그 플랫폼을 만든 과정을 설명하고, 운영하며 얻은 교훈을 정리합니다.',
      is_domestic: true,
      category: 'tech',
      source_name: '당근마켓 기술블로그',
    });
    expect(result.content).toBeNull();
    expect(result.preview_text).toBeTruthy();
    expect(result.preview_text!.length).toBeLessThanOrEqual(SUMMARY_PAGE_PREVIEW_CHARS + 2);
  });

  it('본문이 없으면 읽는 시간도 없다', () => {
    expect(toPublicArticle({ id: '1', content: null }).reading_minutes).toBeNull();
  });
});

describe('publicDescription', () => {
  const base = {
    title: '사용자 행동 로그 플랫폼 개발기',
    description: '원문 설명 '.repeat(40),
    summary:
      '당근은 로그 관리를 위해 이벤트센터를 만들었습니다. 코드 기반 관리에서 UI 중심으로 바꿔 로그 수집과 분석 효율을 높였습니다.',
    is_domestic: true,
    category: 'tech',
    source_name: '당근마켓 기술블로그',
  };

  it('AI 요약이 있으면 요약을 쓴다', () => {
    expect(publicDescription(base)).toBe(base.summary);
  });

  it('AI 요약이 없으면 원문 설명을 짧게 자른다', () => {
    const text = publicDescription({ ...base, is_domestic: false });
    expect(text.length).toBeLessThanOrEqual(MAX_SOURCE_EXCERPT_LENGTH + 1);
    expect(text.endsWith('…')).toBe(true);
  });

  it('설명이 없으면 빈 문자열', () => {
    expect(publicDescription({ ...base, is_domestic: false, description: '' })).toBe('');
  });
});
