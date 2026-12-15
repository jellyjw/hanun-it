import type { SupabaseClient } from '@supabase/supabase-js';

/**
 * 한눈IT 게시판: 운영자가 직접 쓰는 공지사항·에디터 생각·업데이트 로그(마크다운).
 * 한눈IT가 직접 쓴 글이라 애드센스가 말하는 자체 콘텐츠다. 다만 너무 짧은 글은
 * "가치 낮은 콘텐츠"로 보일 수 있어서 색인·광고에 글자 수 기준을 둔다.
 * 테이블: supabase/migrations/20261215_posts.sql
 *
 * 이 파일은 관리자 에디터(클라이언트)에서도 import하므로 서버 전용 모듈을 쓰지 않는다.
 * 마크다운 → HTML 변환은 ./render.ts(서버 전용)에 있다.
 */

export type PostStatus = 'draft' | 'published';

/** 게시판 분류. 순서대로 탭에 나온다. */
export const POST_CATEGORIES = [
  { value: 'notice', label: '공지사항' },
  { value: 'thoughts', label: '에디터 생각' },
  { value: 'changelog', label: '업데이트 로그' },
] as const;

export type PostCategory = (typeof POST_CATEGORIES)[number]['value'];
export const DEFAULT_CATEGORY: PostCategory = 'thoughts';

export function isPostCategory(value: unknown): value is PostCategory {
  return POST_CATEGORIES.some((c) => c.value === value);
}

export function categoryLabel(value: string | null | undefined): string {
  return POST_CATEGORIES.find((c) => c.value === value)?.label ?? '에디터 생각';
}

export interface Post {
  id: string;
  slug: string;
  title: string;
  summary: string;
  content: string;
  category: PostCategory;
  cover_image: string | null;
  tags: string[];
  series: string | null;
  author_name: string;
  status: PostStatus;
  published_at: string | null;
  created_at: string;
  updated_at: string;
}

export const MAX_TITLE_LENGTH = 100;
export const MAX_SUMMARY_LENGTH = 300;
export const MAX_CONTENT_LENGTH = 100_000;
export const MAX_TAGS = 5;
export const MAX_TAG_LENGTH = 20;
export const MAX_SERIES_LENGTH = 50;
export const MAX_AUTHOR_LENGTH = 30;
export const DEFAULT_AUTHOR = '한눈IT 에디터';

/** 이보다 짧은 글은 공개는 되지만 검색 색인·사이트맵에서 뺀다(공백 제외 본문 글자 수). */
export const MIN_INDEXABLE_TEXT_LENGTH = 300;
/** 이 이상인 글에만 광고를 붙인다(공백 제외 본문 글자 수). */
export const MIN_AD_TEXT_LENGTH = 800;

/** /board/tags, /board/category 와 겹치지 않도록 쓰면 안 되는 주소 */
const RESERVED_SLUGS = new Set(['tags', 'category', 'series', 'new']);

export const POST_LIST_COLUMNS =
  'id, slug, title, summary, content, category, cover_image, tags, series, author_name, status, published_at, created_at, updated_at';

export function isValidSlug(slug: string): boolean {
  return /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug) && slug.length <= 80 && !RESERVED_SLUGS.has(slug);
}

/** 새 글의 기본 주소. 예: 2026-12-15 → "post-20261215-k3f9" */
export function defaultSlug(date: Date = new Date(), random: () => number = Math.random): string {
  const kst = new Date(date.getTime() + 9 * 60 * 60 * 1000);
  const ymd = kst.toISOString().slice(0, 10).replace(/-/g, '');
  const suffix = Math.floor(random() * 36 ** 4)
    .toString(36)
    .padStart(4, '0');
  return `post-${ymd}-${suffix}`;
}

/** "#React, 회고 ,react" → ["React", "회고"] (대소문자 무시 중복 제거, 최대 5개) */
export function normalizeTags(input: unknown): string[] {
  const raw = Array.isArray(input) ? input : typeof input === 'string' ? input.split(',') : [];
  const seen = new Set<string>();
  const tags: string[] = [];
  for (const value of raw) {
    if (typeof value !== 'string') continue;
    const tag = value
      .trim()
      .replace(/^#+/, '')
      .replace(/[/?#%\\]/g, '')
      .replace(/\s+/g, ' ')
      .slice(0, MAX_TAG_LENGTH)
      .trim();
    if (!tag || seen.has(tag.toLowerCase())) continue;
    seen.add(tag.toLowerCase());
    tags.push(tag);
    if (tags.length >= MAX_TAGS) break;
  }
  return tags;
}

/** 마크다운 기호·코드 블록·이미지·링크 주소를 걷어낸 본문 텍스트 */
export function plainText(markdown: string): string {
  return (markdown ?? '')
    .replace(/```[\s\S]*?```/g, ' ')
    .replace(/!\[[^\]]*\]\([^)]*\)/g, ' ')
    .replace(/\[([^\]]*)\]\([^)]*\)/g, '$1')
    .replace(/<[^>]+>/g, ' ')
    .replace(/^\s{0,3}(#{1,6}|>|[-*+]|\d+\.)\s+/gm, '')
    .replace(/[*_`~|]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

/** 공백을 뺀 본문 글자 수(코드 블록 제외). 색인·광고 기준에 쓴다. */
export function textLength(markdown: string): number {
  return plainText(markdown).replace(/\s/g, '').length;
}

/** 읽는 시간(분). 한국어 기준 1분에 500자 정도. */
export function readingMinutes(markdown: string): number {
  return Math.max(1, Math.round(textLength(markdown) / 500));
}

export function isIndexablePost(post: Pick<Post, 'status' | 'content'>): boolean {
  return post.status === 'published' && textLength(post.content) >= MIN_INDEXABLE_TEXT_LENGTH;
}

export function isAdEligiblePost(post: Pick<Post, 'status' | 'content'>): boolean {
  return post.status === 'published' && textLength(post.content) >= MIN_AD_TEXT_LENGTH;
}

/** 목록·메타 설명. 요약을 직접 쓰지 않았으면 본문 앞부분을 쓴다. */
export function postExcerpt(post: Pick<Post, 'summary' | 'content'>, max = 160): string {
  const source = post.summary?.trim() || plainText(post.content);
  return source.length > max ? `${source.slice(0, max - 1).trimEnd()}…` : source;
}

/** 공개 전 확인. 문제가 있으면 사용자에게 보여 줄 문장을, 없으면 null. */
export function validateForPublish(post: Pick<Post, 'title' | 'content' | 'slug'>): string | null {
  if (post.title.trim().length < 2) return '제목을 2자 이상 써 주세요.';
  if (!isValidSlug(post.slug)) return '주소(slug)는 영문 소문자, 숫자, -만 쓸 수 있어요.';
  if (textLength(post.content) < 50) return '본문을 50자 이상 써 주세요.';
  return null;
}

export function formatPostDate(iso: string | null | undefined): string {
  return iso
    ? new Date(iso).toLocaleDateString('ko-KR', {
        year: 'numeric',
        month: 'long',
        day: 'numeric',
        timeZone: 'Asia/Seoul',
      })
    : '';
}

export function isMissingTableError(error: { code?: string; message?: string } | null | undefined): boolean {
  if (!error) return false;
  return error.code === '42P01' || error.code === 'PGRST205' || /relation .*posts/.test(error.message ?? '');
}

// ---- 공개 데이터 조회 (anon 키 + RLS: 공개 글만 보인다) ----

export async function getPublishedPosts(client: SupabaseClient, limit = 100): Promise<Post[]> {
  const { data, error } = await client
    .from('posts')
    .select(POST_LIST_COLUMNS)
    .eq('status', 'published')
    .order('published_at', { ascending: false })
    .limit(limit);
  if (error) {
    // 마이그레이션 전이면 빈 목록으로 둔다(페이지가 500이 나지 않도록).
    if (!isMissingTableError(error)) console.error('getPublishedPosts error:', error);
    return [];
  }
  return (data ?? []) as Post[];
}

export async function getPublishedPostsByCategory(client: SupabaseClient, category: PostCategory): Promise<Post[]> {
  const { data, error } = await client
    .from('posts')
    .select(POST_LIST_COLUMNS)
    .eq('status', 'published')
    .eq('category', category)
    .order('published_at', { ascending: false })
    .limit(200);
  if (error) {
    if (!isMissingTableError(error)) console.error('getPublishedPostsByCategory error:', error);
    return [];
  }
  return (data ?? []) as Post[];
}

export async function getPublishedPostBySlug(client: SupabaseClient, slug: string): Promise<Post | null> {
  if (!isValidSlug(slug)) return null;
  const { data, error } = await client
    .from('posts')
    .select(POST_LIST_COLUMNS)
    .eq('status', 'published')
    .eq('slug', slug)
    .maybeSingle();
  if (error) {
    if (!isMissingTableError(error)) console.error('getPublishedPostBySlug error:', error);
    return null;
  }
  return (data as Post) ?? null;
}

/** 같은 시리즈의 공개 글(오래된 순) */
export async function getSeriesPosts(client: SupabaseClient, series: string): Promise<Pick<Post, 'slug' | 'title'>[]> {
  const { data } = await client
    .from('posts')
    .select('slug, title, published_at')
    .eq('status', 'published')
    .eq('series', series)
    .order('published_at', { ascending: true })
    .limit(100);
  return (data ?? []) as Pick<Post, 'slug' | 'title'>[];
}

export async function getPublishedPostsByTag(client: SupabaseClient, tag: string): Promise<Post[]> {
  const { data, error } = await client
    .from('posts')
    .select(POST_LIST_COLUMNS)
    .eq('status', 'published')
    .contains('tags', [tag])
    .order('published_at', { ascending: false })
    .limit(100);
  if (error) {
    if (!isMissingTableError(error)) console.error('getPublishedPostsByTag error:', error);
    return [];
  }
  return (data ?? []) as Post[];
}
