import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@/utils/supabase/server';
import { EXCLUDED_SOURCES_FILTER } from '@/utils/articleQuality';
import { ARTICLE_LIST_SELECT } from '@/app/articles/listQuery';
import { fetchMixedDomesticLatest } from '@/app/articles/mixedList';

// 5분 캐싱
export const revalidate = 300;

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const category = searchParams.get('category');
    const isDomestic = searchParams.get('domestic');
    const searchValue = searchParams.get('searchValue');
    const sort = searchParams.get('sort') || 'latest';
    const page = parseInt(searchParams.get('page') || '1');
    const limit = parseInt(searchParams.get('limit') || '20');
    const offset = (page - 1) * limit;

    // 캐시 키 생성
    const cacheKey = `articles-${category}-${isDomestic}-${searchValue}-${sort}-${page}-${limit}`;

    const supabase = await createClient();

    // 국내 최신순 기본 목록은 GeekNews를 페이지마다 일정 개수만 섞어 보여준다(첫 화면 쏠림 방지).
    if (category === 'domestic' && sort === 'latest' && !(searchValue && searchValue.trim())) {
      const { articles, total } = await fetchMixedDomesticLatest(supabase, page, limit);
      const totalPages = Math.ceil(total / limit);
      const response = NextResponse.json({
        success: true,
        articles,
        pagination: { page, limit, total, totalPages, hasNext: page < totalPages, hasPrev: page > 1 },
        searchValue,
        sort,
        maxViewCount: 0,
      });
      response.headers.set('Cache-Control', 'public, s-maxage=300, stale-while-revalidate=600');
      return response;
    }

    // 단일 쿼리로 필요한 데이터만 조회
    let query = supabase
      .from('articles')
      .select(ARTICLE_LIST_SELECT, {
        count: 'exact',
      })
      // 수집을 중단한 출처(홍보글 위주)는 목록에서도 뺀다.
      .not('source_name', 'in', EXCLUDED_SOURCES_FILTER);

    // 검색어 필터
    if (searchValue && searchValue.trim()) {
      query = query.or(
        `title.ilike.%${searchValue}%,description.ilike.%${searchValue}%,source_name.ilike.%${searchValue}%`,
      );
    }

    // 카테고리 필터
    if (category && category !== 'all') {
      if (category === 'domestic') {
        query = query.eq('is_domestic', true);
      } else if (category === 'foreign') {
        query = query.eq('is_domestic', false);
      } else if (category === 'ai-data') {
        // AI/Data 통합 카테고리 - ai 또는 data 중 하나라도 매칭
        query = query.in('category', ['ai', 'data']);
      } else if (category === 'weekly') {
        const sevenDaysAgo = new Date();
        sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);
        query = query.gte('pub_date', sevenDaysAgo.toISOString());
      } else if (category === 'it-news') {
        try {
          const response = await fetch(`${request.url.replace('/api/articles', '/api/it-news')}`, {
            headers: {
              Accept: 'application/json',
              'Content-Type': 'application/json',
            },
          });

          if (!response.ok) {
            throw new Error(`IT News API failed: ${response.statusText}`);
          }

          const data = await response.json();
          return NextResponse.json(data);
        } catch (error) {
          console.error('IT News API error:', error);
          return NextResponse.json({
            success: false,
            articles: [],
            pagination: { page: 1, limit: 20, total: 0, totalPages: 0, hasNext: false, hasPrev: false },
            error: 'IT 뉴스를 불러올 수 없습니다.',
          });
        }
      } else {
        query = query.eq('category', category);
      }
    }

    // 기존 domestic 파라미터 지원
    if (isDomestic !== null && category !== 'domestic' && category !== 'foreign') {
      query = query.eq('is_domestic', isDomestic === 'true');
    }

    // DB 레벨에서 정렬 및 페이지네이션
    if (sort === 'latest') {
      query = query.order('pub_date', { ascending: false });
    } else if (sort === 'popular') {
      query = query
        .order('view_count', { ascending: false, nullsFirst: false })
        .order('pub_date', { ascending: false });
    } else if (sort === 'comments') {
      // comment_count 컬럼은 마이그레이션 적용 후 사용 가능
      // 적용 전까지는 view_count 기반 정렬로 fallback
      query = query
        .order('view_count', { ascending: false, nullsFirst: false })
        .order('pub_date', { ascending: false });
    }

    // 페이지네이션
    query = query.range(offset, offset + limit - 1);

    const { data: articles, error, count } = await query;

    if (error) {
      throw error;
    }

    const articlesWithCommentCount = articles || [];

    // 최대 조회수는 첫 번째 아이템에서 가져오기 (정렬된 상태)
    const maxViewCount = articlesWithCommentCount[0]?.view_count || 0;

    const totalPages = Math.ceil((count || 0) / limit);

    const response = NextResponse.json({
      success: true,
      articles: articlesWithCommentCount,
      pagination: {
        page,
        limit,
        total: count || 0,
        totalPages,
        hasNext: page < totalPages,
        hasPrev: page > 1,
      },
      searchValue,
      sort,
      maxViewCount,
    });

    // 캐시 헤더 추가
    response.headers.set('Cache-Control', 'public, s-maxage=300, stale-while-revalidate=600');

    return response;
  } catch (error) {
    console.error('아티클 조회 중 오류:', error);
    return NextResponse.json({ success: false, error: '아티클 조회 중 오류가 발생했습니다.' }, { status: 500 });
  }
}
