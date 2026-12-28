import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import RelatedArticles from '@/components/articles/RelatedArticles';
import { buildFeedXml, FEED_LIMIT } from '@/lib/feed';
import type { IndexableArticle } from '@/lib/indexableArticles';
import { pickRelatedArticles, RELATED_COUNT, type RelatedCandidate } from '@/lib/relatedArticles';

const SUMMARY =
  '한눈IT가 만든 요약이에요. 이 글은 서비스 장애를 겪은 뒤 원인을 찾고 구조를 바꾼 과정을 자세히 설명하고, 개선 뒤의 결과도 함께 보여 줘요.';

const article = (id: string, extra: Partial<RelatedCandidate> = {}): RelatedCandidate => ({
  id,
  title: `제목 ${id}`,
  description: '원문 발췌',
  summary: SUMMARY,
  is_domestic: true,
  category: 'tech',
  source_name: '토스 기술블로그',
  pub_date: '2026-12-01T00:00:00Z',
  ...extra,
});
const insight = (...keywords: string[]) => ({ keywords, level: '중급', audience: '백엔드 개발자' });

describe('pickRelatedArticles', () => {
  const current = { id: 'me', source_name: '당근마켓 기술블로그', insight: insight('Kafka', 'Redis') };

  it('키워드가 겹치는 글, 같은 출처 글 순으로 고르고 바로 앞 글 2개를 항상 넣는다', () => {
    const older = ['p1', 'p2', 'p3', 'p4'].map((id) => article(id));
    const recent = [
      article('same-source', { source_name: '당근마켓 기술블로그' }),
      article('keyword', { insight: insight('kafka') }),
    ];
    const ids = pickRelatedArticles(current, older, recent).map((a) => a.id);
    expect(ids).toEqual(['keyword', 'same-source', 'p3', 'p1', 'p2']);
  });

  it('자기 자신, 중복, 검색에서 빠지는 글은 넣지 않는다', () => {
    const older = [article('me'), article('a'), article('geek', { source_name: 'GeekNews' })];
    const recent = [article('a'), article('no-summary', { summary: '' })];
    expect(pickRelatedArticles(current, older, recent).map((a) => a.id)).toEqual(['a']);
  });

  it('정해진 개수를 넘기지 않고, 요약 같은 다른 필드는 내보내지 않는다', () => {
    const many = Array.from({ length: 20 }, (_, i) => article(`n${i}`));
    const result = pickRelatedArticles(current, many, many);
    expect(result).toHaveLength(RELATED_COUNT);
    expect(Object.keys(result[0]).sort()).toEqual(['id', 'pub_date', 'source_name', 'title']);
  });
});

describe('RelatedArticles', () => {
  it('기사 상세로 가는 링크를 그린다', () => {
    render(<RelatedArticles articles={[article('abc') as never]} />);
    expect(screen.getByRole('link', { name: /제목 abc/ })).toHaveAttribute('href', '/articles/abc');
  });

  it('글이 없으면 아무것도 그리지 않는다', () => {
    const { container } = render(<RelatedArticles articles={[]} />);
    expect(container).toBeEmptyDOMElement();
  });
});

describe('buildFeedXml', () => {
  const item = (id: string, extra = {}) => ({ ...article(id), updated_at: null, ...extra }) as IndexableArticle;

  it('원문 발췌 대신 한눈IT 요약을 싣고 특수문자를 처리해 올바른 XML을 만든다', () => {
    const xml = buildFeedXml('https://hanun-it.com', [item('x', { title: 'A & B <C>\u0008' })]);
    const doc = new DOMParser().parseFromString(xml, 'text/xml');
    expect(doc.querySelector('parsererror')).toBeNull();
    expect(doc.querySelector('item > title')?.textContent).toBe('A & B <C>');
    expect(doc.querySelector('item > description')?.textContent).toBe(SUMMARY);
    expect(doc.querySelector('item > link')?.textContent).toBe('https://hanun-it.com/articles/x');
  });

  it('최대 개수까지만 싣는다', () => {
    const xml = buildFeedXml(
      'https://hanun-it.com',
      Array.from({ length: FEED_LIMIT + 5 }, (_, i) => item(`i${i}`)),
    );
    expect(xml.match(/<item>/g)).toHaveLength(FEED_LIMIT);
  });
});
