import Link from 'next/link';
import dayjs from 'dayjs';
import { createPublicClient } from '@/utils/supabase/server';
import { EXCLUDED_SOURCES_FILTER } from '@/utils/articleQuality';

interface SummaryRow {
  id: string;
  title: string;
  summary: string;
  source_name: string;
  pub_date: string;
}

async function getLatestSummaries(): Promise<SummaryRow[]> {
  try {
    const supabase = createPublicClient();
    const { data } = await supabase
      .from('articles')
      .select('id, title, summary, source_name, pub_date')
      .eq('is_domestic', true)
      .not('summary', 'is', null)
      .neq('summary', '')
      .not('source_name', 'in', EXCLUDED_SOURCES_FILTER)
      .order('pub_date', { ascending: false })
      .limit(12);
    return (data as SummaryRow[]) ?? [];
  } catch (error) {
    console.error('최신 요약 조회 실패:', error);
    return [];
  }
}

/**
 * 서버에서 그리는 "AI 요약 최신 글" 목록.
 * 위쪽 아티클 목록은 클라이언트에서 불러오므로 첫 HTML에는 비어 있다. 검색엔진과 애드센스 심사 크롤러가
 * 첫 HTML만 보고도 이 페이지의 자체 콘텐츠(요약)를 볼 수 있도록 서버에서 그린다.
 */
export async function LatestSummaries() {
  const items = await getLatestSummaries();
  if (items.length === 0) return null;

  return (
    <section aria-labelledby="latest-summaries" className="container mx-auto px-3 pb-12 sm:px-6">
      <div className="border-t border-gray-200 pt-10">
        <h2 id="latest-summaries" className="text-xl font-bold text-gray-900 sm:text-2xl">
          AI가 요약한 최신 기술 블로그 글
        </h2>
        <p className="mt-2 text-sm text-gray-600">
          국내 IT 기업 기술 블로그의 새 글을 한눈IT가 읽고 핵심만 정리했습니다. 제목을 누르면 요약과 원문 링크를 볼 수
          있습니다.
        </p>
        <ul className="mt-6 grid grid-cols-1 gap-6 md:grid-cols-2">
          {items.map((item) => (
            <li key={item.id} className="rounded-lg border border-gray-200 p-5">
              <p className="text-xs text-gray-500">
                {item.source_name} · {dayjs(item.pub_date).format('YYYY.MM.DD')}
              </p>
              <h3 className="mt-1 font-semibold text-gray-900">
                <Link href={`/articles/${item.id}`} className="hover:text-purple-700 hover:underline">
                  {item.title}
                </Link>
              </h3>
              <p className="mt-2 line-clamp-4 text-sm leading-relaxed text-gray-700">{item.summary}</p>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
