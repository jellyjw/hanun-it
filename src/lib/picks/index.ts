import type { SupabaseClient } from '@supabase/supabase-js';
import type { NewsletterPick } from '@/types/newsletter';

/**
 * 이번 주 한눈 픽: 운영자가 매주 글을 골라 "왜 읽을 만한지"를 직접 쓰는 큐레이션.
 * 한눈IT가 직접 쓴 글이라 애드센스가 말하는 자체 콘텐츠가 되고, 같은 내용을 주간 뉴스레터에도 싣는다.
 * 테이블: supabase/migrations/20261214_weekly_picks.sql
 */

export interface PickItem {
  article_id: string;
  comment: string;
}

export interface WeeklyPick {
  id: string;
  slug: string;
  title: string;
  intro: string;
  items: PickItem[];
  status: 'draft' | 'published';
  published_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface PickArticle {
  id: string;
  title: string;
  source_name: string;
  thumbnail: string | null;
  pub_date: string;
  link: string;
  summary: string | null;
  description: string | null;
  is_domestic: boolean;
  category: string;
}

export interface PickWithArticles extends WeeklyPick {
  entries: { article: PickArticle; comment: string }[];
}

export const MAX_PICK_ITEMS = 10;
export const MAX_COMMENT_LENGTH = 600;
export const MAX_INTRO_LENGTH = 1500;
export const MAX_TITLE_LENGTH = 80;

export const PICK_ARTICLE_COLUMNS =
  'id, title, source_name, thumbnail, pub_date, link, summary, description, is_domestic, category';

/** 한국 시간 기준 날짜 */
function toKst(date: Date): Date {
  return new Date(date.getTime() + 9 * 60 * 60 * 1000);
}

/** ISO 주차 슬러그(한국 시간 기준). 예: 2026-12-14 → "2026-w51" */
export function weekSlug(date: Date = new Date()): string {
  const kst = toKst(date);
  const d = new Date(Date.UTC(kst.getUTCFullYear(), kst.getUTCMonth(), kst.getUTCDate()));
  const day = d.getUTCDay() || 7;
  d.setUTCDate(d.getUTCDate() + 4 - day); // 그 주의 목요일
  const yearStart = new Date(Date.UTC(d.getUTCFullYear(), 0, 1));
  const week = Math.ceil(((d.getTime() - yearStart.getTime()) / 86_400_000 + 1) / 7);
  return `${d.getUTCFullYear()}-w${String(week).padStart(2, '0')}`;
}

const WEEK_NAMES = ['첫째', '둘째', '셋째', '넷째', '다섯째'];

/** "12월 셋째 주 한눈 픽" (그 주 월요일이 속한 달 기준, 한국 시간) */
export function defaultPickTitle(date: Date = new Date()): string {
  const kst = toKst(date);
  const monday = new Date(Date.UTC(kst.getUTCFullYear(), kst.getUTCMonth(), kst.getUTCDate()));
  monday.setUTCDate(monday.getUTCDate() - ((monday.getUTCDay() + 6) % 7));
  const weekIndex = Math.floor((monday.getUTCDate() - 1) / 7);
  return `${monday.getUTCMonth() + 1}월 ${WEEK_NAMES[weekIndex]} 주 한눈 픽`;
}

export function isValidSlug(slug: string): boolean {
  return /^[a-z0-9][a-z0-9-]{1,40}$/.test(slug);
}

/** 관리자 입력을 저장 가능한 형태로 맞춘다. 같은 글은 한 번만, 최대 10개. */
export function normalizeItems(input: unknown): PickItem[] {
  if (!Array.isArray(input)) return [];
  const seen = new Set<string>();
  const items: PickItem[] = [];
  for (const raw of input) {
    if (!raw || typeof raw !== 'object') continue;
    const { article_id, comment } = raw as Record<string, unknown>;
    const id = typeof article_id === 'string' || typeof article_id === 'number' ? String(article_id).trim() : '';
    if (!id || seen.has(id)) continue;
    seen.add(id);
    items.push({
      article_id: id,
      comment: typeof comment === 'string' ? comment.trim().slice(0, MAX_COMMENT_LENGTH) : '',
    });
    if (items.length >= MAX_PICK_ITEMS) break;
  }
  return items;
}

/** 공개 전에 확인할 것. 문제가 있으면 사유를, 없으면 null. */
export function validateForPublish(pick: Pick<WeeklyPick, 'title' | 'intro' | 'items'>): string | null {
  if (!pick.title.trim()) return '제목을 입력해 주세요.';
  if (pick.items.length < 3) return '글을 3개 이상 골라 주세요.';
  const missing = pick.items.filter((item) => item.comment.trim().length < 20).length;
  if (missing > 0) return `추천 이유가 비어 있거나 너무 짧은 글이 ${missing}개 있어요. (글마다 20자 이상)`;
  return null;
}

/** 소개글 앞부분(메타 설명, 목록 카드용) */
export function pickExcerpt(pick: Pick<WeeklyPick, 'intro' | 'items'>, max = 140): string {
  const base = pick.intro.trim() || pick.items.map((i) => i.comment).join(' ');
  const text = base.replace(/\s+/g, ' ').trim();
  return text.length > max ? `${text.slice(0, max - 1)}…` : text;
}

/** 픽 항목 순서대로 기사 정보를 붙인다. 지워진 기사는 빠진다. */
export async function attachArticles(supabase: SupabaseClient, pick: WeeklyPick): Promise<PickWithArticles> {
  const ids = pick.items.map((i) => i.article_id);
  if (ids.length === 0) return { ...pick, entries: [] };
  const { data } = await supabase.from('articles').select(PICK_ARTICLE_COLUMNS).in('id', ids);
  const byId = new Map(((data ?? []) as PickArticle[]).map((a) => [String(a.id), a]));
  const entries = pick.items
    .map((item) => ({ article: byId.get(item.article_id), comment: item.comment }))
    .filter((e): e is { article: PickArticle; comment: string } => !!e.article);
  return { ...pick, entries };
}

export async function getPublishedPicks(supabase: SupabaseClient, limit = 30): Promise<WeeklyPick[]> {
  const { data, error } = await supabase
    .from('weekly_picks')
    .select('*')
    .eq('status', 'published')
    .order('published_at', { ascending: false })
    .limit(limit);
  if (error) {
    // 마이그레이션 전에는 테이블이 없다. 빈 목록으로 둔다.
    console.warn('[picks] 공개 픽 조회 실패:', error.message);
    return [];
  }
  return (data ?? []) as WeeklyPick[];
}

export async function getPublishedPickBySlug(supabase: SupabaseClient, slug: string): Promise<PickWithArticles | null> {
  if (!isValidSlug(slug)) return null;
  const { data, error } = await supabase
    .from('weekly_picks')
    .select('*')
    .eq('slug', slug)
    .eq('status', 'published')
    .maybeSingle();
  if (error || !data) return null;
  return attachArticles(supabase, data as WeeklyPick);
}

/** 뉴스레터용: 최근 days일 안에 공개된 가장 최근 픽 */
export async function getRecentPublishedPick(supabase: SupabaseClient, days = 8): Promise<PickWithArticles | null> {
  const since = new Date(Date.now() - days * 86_400_000).toISOString();
  const { data, error } = await supabase
    .from('weekly_picks')
    .select('*')
    .eq('status', 'published')
    .gte('published_at', since)
    .order('published_at', { ascending: false })
    .limit(1)
    .maybeSingle();
  if (error || !data) return null;
  return attachArticles(supabase, data as WeeklyPick);
}

/** 뉴스레터에 실을 형태로 바꾼다. */
export function toNewsletterPick(pick: PickWithArticles | null): NewsletterPick | null {
  if (!pick || pick.entries.length === 0) return null;
  return {
    slug: pick.slug,
    title: pick.title,
    intro: pick.intro,
    entries: pick.entries.map(({ article, comment }) => ({
      id: String(article.id),
      title: article.title,
      source_name: article.source_name,
      comment,
    })),
  };
}
