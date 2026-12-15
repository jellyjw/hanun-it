import type { SupabaseClient } from '@supabase/supabase-js';
import { EXCLUDED_SOURCES_FILTER, SECONDHAND_SUMMARY_SOURCE_NAMES } from '@/utils/articleQuality';
import { ARTICLE_LIST_SELECT } from './listQuery';

/**
 * 국내 최신순 목록에서 GeekNews가 화면을 덮지 않게 섞어 보여준다.
 * GeekNews는 하루 수십 건씩 올라와 기업 기술 블로그 글보다 몇 배 많아서, 그냥 최신순으로 두면
 * 첫 화면이 거의 GeekNews였다. 페이지마다 GeekNews는 정해진 개수(기본 3개)만 넣고 나머지는
 * 다른 출처 글로 채운다. 한쪽이 바닥나면 다른 쪽으로 채워서 전체 글은 빠짐없이 페이지에 나온다.
 */
export const HIGH_VOLUME_SOURCE_NAMES = SECONDHAND_SUMMARY_SOURCE_NAMES;
export const HIGH_VOLUME_PER_PAGE = 3;

const HIGH_VOLUME_FILTER = `(${HIGH_VOLUME_SOURCE_NAMES.map((n) => `"${n}"`).join(',')})`;

export interface MixedSlices {
  mainOffset: number;
  mainTake: number;
  extraOffset: number;
  extraTake: number;
}

/**
 * page(1부터)에 들어갈 두 목록의 구간. main = 일반 출처, extra = GeekNews 같은 대량 출처.
 * 앞 페이지들에서 각각 몇 개를 썼는지 누적으로 계산하므로 페이지를 건너뛰어도 겹치거나 빠지지 않는다.
 */
export function mixedSlices(
  page: number,
  pageSize: number,
  mainCount: number,
  extraCount: number,
  extraPerPage = HIGH_VOLUME_PER_PAGE,
): MixedSlices {
  const extraBefore = (p: number) => {
    const total = Math.min(pageSize * p, mainCount + extraCount);
    // 원하는 만큼(extraPerPage*p) 쓰되, 일반 글이 모자라면 그만큼 더 쓰고, 대량 출처 글이 모자라면 있는 만큼만
    return Math.min(extraCount, Math.max(extraPerPage * p, total - mainCount));
  };
  const mainBefore = (p: number) => Math.min(pageSize * p, mainCount + extraCount) - extraBefore(p);

  const p = Math.max(0, page - 1);
  const extraOffset = extraBefore(p);
  const mainOffset = mainBefore(p);
  return {
    mainOffset,
    mainTake: Math.max(0, mainBefore(p + 1) - mainOffset),
    extraOffset,
    extraTake: Math.max(0, extraBefore(p + 1) - extraOffset),
  };
}

/** extra를 main 사이에 고르게 끼워 넣는다(맨 앞이 아니라 중간중간). */
export function interleave<T>(main: T[], extra: T[]): T[] {
  if (extra.length === 0) return main;
  if (main.length === 0) return extra;
  const result: T[] = [];
  const total = main.length + extra.length;
  let m = 0;
  let e = 0;
  for (let i = 0; i < total; i++) {
    // extra j번째는 전체의 (j+1)/(extra+1) 지점 근처에 둔다.
    const slotForExtra = Math.floor(((e + 1) * total) / (extra.length + 1));
    if (e < extra.length && (i >= slotForExtra || m >= main.length)) result.push(extra[e++]);
    else result.push(main[m++]);
  }
  return result;
}

/** 국내 최신순 한 페이지를 섞어서 가져온다. /api/articles와 /articles 서버 첫 화면이 같이 쓴다. */
export async function fetchMixedDomesticLatest(supabase: SupabaseClient, page: number, limit: number) {
  const base = (columns: string, options?: { count: 'exact'; head: true }) =>
    supabase
      .from('articles')
      .select(columns, options)
      .not('source_name', 'in', EXCLUDED_SOURCES_FILTER)
      .eq('is_domestic', true);

  const [mainCountRes, extraCountRes] = await Promise.all([
    base('id', { count: 'exact', head: true }).not('source_name', 'in', HIGH_VOLUME_FILTER),
    base('id', { count: 'exact', head: true }).in('source_name', HIGH_VOLUME_SOURCE_NAMES),
  ]);
  if (mainCountRes.error) throw mainCountRes.error;
  if (extraCountRes.error) throw extraCountRes.error;
  const mainCount = mainCountRes.count ?? 0;
  const extraCount = extraCountRes.count ?? 0;

  const s = mixedSlices(page, limit, mainCount, extraCount);
  const [mainRes, extraRes] = await Promise.all([
    s.mainTake > 0
      ? base(ARTICLE_LIST_SELECT)
          .not('source_name', 'in', HIGH_VOLUME_FILTER)
          .order('pub_date', { ascending: false })
          .range(s.mainOffset, s.mainOffset + s.mainTake - 1)
      : Promise.resolve({ data: [], error: null }),
    s.extraTake > 0
      ? base(ARTICLE_LIST_SELECT)
          .in('source_name', HIGH_VOLUME_SOURCE_NAMES)
          .order('pub_date', { ascending: false })
          .range(s.extraOffset, s.extraOffset + s.extraTake - 1)
      : Promise.resolve({ data: [], error: null }),
  ]);
  if (mainRes.error) throw mainRes.error;
  if (extraRes.error) throw extraRes.error;

  return {
    articles: interleave(mainRes.data ?? [], extraRes.data ?? []),
    total: mainCount + extraCount,
  };
}
