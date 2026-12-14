import { describe, it, expect } from 'vitest';
import { hasOriginalSummary } from '@/utils/articleQuality';

const AI_SUMMARY =
  'HashiCorp는 최근 HCP Terraform 환경에 대한 무단 접근을 확인하고 즉각적인 서비스 차단 조치와 함께 사고 조사를 진행 중이라고 발표했습니다.';

const base = {
  title: 'HashiCorp, HCP Terraform 무단 접근 확인',
  description: 'HashiCorp, HCP Terraform 무단 접근 확인',
  summary: AI_SUMMARY,
  is_domestic: true,
  category: 'news',
  source_name: 'GeekNews',
};

describe('hasOriginalSummary', () => {
  it('국내 기사의 AI 요약은 자체 콘텐츠로 본다', () => {
    expect(hasOriginalSummary(base)).toBe(true);
  });

  it('제목을 그대로 되풀이한 요약은 제외한다', () => {
    expect(hasOriginalSummary({ ...base, summary: base.title })).toBe(false);
  });

  it('요약 실패로 들어간 RSS 발췌(description 앞 300자)는 제외한다', () => {
    const description = `${AI_SUMMARY} ${'긴 원문 발췌 '.repeat(50)}`;
    expect(hasOriginalSummary({ ...base, description, summary: description.trim().slice(0, 300) })).toBe(false);
  });

  it('너무 짧은 요약은 제외한다', () => {
    expect(hasOriginalSummary({ ...base, summary: '짧은 요약입니다.' })).toBe(false);
  });

  it('해외 기사, IT 뉴스, 제외 출처는 제외한다', () => {
    expect(hasOriginalSummary({ ...base, is_domestic: false })).toBe(false);
    expect(hasOriginalSummary({ ...base, category: 'it-news' })).toBe(false);
    expect(hasOriginalSummary({ ...base, source_name: '티빙 기술블로그' })).toBe(false);
  });
});
