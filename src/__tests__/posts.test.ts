import { describe, expect, it } from 'vitest';
import {
  categoryLabel,
  defaultSlug,
  isPostCategory,
  isAdEligiblePost,
  isIndexablePost,
  isValidSlug,
  MIN_AD_TEXT_LENGTH,
  MIN_INDEXABLE_TEXT_LENGTH,
  normalizeTags,
  plainText,
  postExcerpt,
  textLength,
  validateForPublish,
} from '@/lib/posts';
import { renderPostMarkdown } from '@/lib/posts/render';

describe('posts helpers', () => {
  it('validates slugs and reserves route names', () => {
    expect(isValidSlug('my-first-post')).toBe(true);
    expect(isValidSlug('post-20261215-ab12')).toBe(true);
    expect(isValidSlug('My Post')).toBe(false);
    expect(isValidSlug('한글')).toBe(false);
    expect(isValidSlug('tags')).toBe(false);
    expect(isValidSlug('category')).toBe(false);
    expect(isValidSlug('-x')).toBe(false);
  });

  it('makes a default slug in KST date', () => {
    // 2026-12-14 20:00 UTC = 2026-12-15 05:00 KST
    expect(defaultSlug(new Date('2026-12-14T20:00:00Z'), () => 0)).toBe('post-20261215-0000');
    expect(isValidSlug(defaultSlug())).toBe(true);
  });

  it('knows board categories', () => {
    expect(isPostCategory('notice')).toBe(true);
    expect(isPostCategory('note')).toBe(true);
    expect(isPostCategory('changelog')).toBe(true);
    expect(isPostCategory('etc')).toBe(false);
    expect(categoryLabel('notice')).toBe('공지사항');
    expect(categoryLabel('note')).toBe('한눈 노트');
    expect(categoryLabel('changelog')).toBe('업데이트 로그');
  });

  it('normalizes tags', () => {
    expect(normalizeTags('#React, 회고 ,react, , Next.js')).toEqual(['React', '회고', 'Next.js']);
    expect(normalizeTags(['a', 'b', 'c', 'd', 'e', 'f'])).toHaveLength(5);
    expect(normalizeTags(['a/b?'])).toEqual(['ab']);
    expect(normalizeTags(null)).toEqual([]);
  });

  it('counts text without markdown, code and whitespace', () => {
    const md = '## 제목\n\n**굵게** [링크](https://x.com)\n\n```ts\nconst a = 1;\n```\n![img](https://x.com/a.png)';
    expect(plainText(md)).toBe('제목 굵게 링크');
    expect(textLength(md)).toBe(6);
  });

  it('gates indexing and ads by length', () => {
    const short = { status: 'published' as const, content: '가'.repeat(MIN_INDEXABLE_TEXT_LENGTH - 1) };
    const medium = { status: 'published' as const, content: '가'.repeat(MIN_INDEXABLE_TEXT_LENGTH) };
    const long = { status: 'published' as const, content: '가'.repeat(MIN_AD_TEXT_LENGTH) };
    expect(isIndexablePost(short)).toBe(false);
    expect(isIndexablePost(medium)).toBe(true);
    expect(isAdEligiblePost(medium)).toBe(false);
    expect(isAdEligiblePost(long)).toBe(true);
    expect(isAdEligiblePost({ ...long, status: 'draft' })).toBe(false);
  });

  it('builds excerpts from summary or content', () => {
    expect(postExcerpt({ summary: '요약', content: '본문' })).toBe('요약');
    expect(postExcerpt({ summary: '', content: '## 제목\n본문입니다' })).toBe('제목 본문입니다');
    expect(postExcerpt({ summary: '가'.repeat(200), content: '' }, 10)).toHaveLength(10);
  });

  it('validates before publishing', () => {
    const ok = { title: '첫 글', slug: 'first', content: '가'.repeat(50) };
    expect(validateForPublish(ok)).toBeNull();
    expect(validateForPublish({ ...ok, title: '' })).toMatch('제목');
    expect(validateForPublish({ ...ok, content: '짧음' })).toMatch('본문');
    expect(validateForPublish({ ...ok, slug: 'Bad Slug' })).toMatch('주소');
  });
});

describe('renderPostMarkdown', () => {
  it('renders markdown with line breaks and highlighted code', () => {
    const html = renderPostMarkdown('첫 줄\n둘째 줄\n\n```ts\nconst a = 1;\n```');
    expect(html).toContain('첫 줄<br />둘째 줄');
    expect(html).toContain('class="hljs language-ts"');
    expect(html).toContain('hljs-keyword');
  });

  it('strips scripts and unsafe links', () => {
    const html = renderPostMarkdown(
      '<script>alert(1)</script>\n\n[x](javascript:alert(1)) <img src="x" onerror="alert(1)">',
    );
    expect(html).not.toContain('<script');
    expect(html).not.toContain('javascript:');
    expect(html).not.toContain('onerror');
  });

  it('opens external links in a new tab', () => {
    expect(renderPostMarkdown('[a](https://example.com)')).toContain('target="_blank"');
    expect(renderPostMarkdown('[a](https://hanun-it.com/blog)')).not.toContain('target="_blank"');
  });
});
