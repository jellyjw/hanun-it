import { describe, it, expect } from 'vitest';
import { hasOriginalSummary, isSpamArticle } from '@/utils/articleQuality';

const AI_SUMMARY =
  'HashiCorp는 최근 HCP Terraform 환경에 대한 무단 접근을 확인하고 즉각적인 서비스 차단 조치와 함께 사고 조사를 진행 중이라고 발표했습니다.';

const base = {
  title: 'HashiCorp, HCP Terraform 무단 접근 확인',
  description: 'HashiCorp, HCP Terraform 무단 접근 확인',
  summary: AI_SUMMARY,
  is_domestic: true,
  category: 'news',
  source_name: '토스 기술블로그',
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

  it('GeekNews처럼 원래 요약 서비스인 출처는 AI 요약이 있어도 제외한다', () => {
    expect(hasOriginalSummary({ ...base, source_name: 'GeekNews' })).toBe(false);
  });
});

describe('isSpamArticle', () => {
  it('flags phone-number and known spam titles', () => {
    expect(isSpamArticle({ title: '09363843642شماره خاله #شماره خاله# تهران' })).toBe(true);
    expect(isSpamArticle({ title: 'Call 0912 345 6789 now' })).toBe(true);
    expect(isSpamArticle({ title: 'همسریابی حلال تهران09361534393' })).toBe(true);
    expect(isSpamArticle({ title: '09013027390' })).toBe(true);
  });

  it('keeps normal tech titles', () => {
    expect(isSpamArticle({ title: 'Rebuilding a tokenizer for Indian languages in a 1.57B model' })).toBe(false);
    expect(isSpamArticle({ title: 'Reading the CVSS 3.1 Score for CVE-2026-78700' })).toBe(false);
    expect(isSpamArticle({ title: 'React 19 출시 2026-12-14 정리' })).toBe(false);
    expect(isSpamArticle({ title: '🌐_Network_IO_Performance_Optimization[20260105212831]' })).toBe(false);
    expect(isSpamArticle({ title: '#javascript #react #webdev #beginners tips' })).toBe(false);
    expect(isSpamArticle({ title: '' })).toBe(false);
  });
});
