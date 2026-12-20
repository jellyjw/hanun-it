import Link from 'next/link';
import { Clock, Gauge, UserRound } from 'lucide-react';
import { estimateReadingMinutes, normalizeInsight } from '@/lib/summarizer/insight';

interface ArticleInsightPanelProps {
  insight: unknown;
  content: string | null | undefined;
  /** 서버가 원문 전체 길이로 미리 계산한 읽는 시간. 있으면 content보다 우선한다(브라우저엔 본문 앞부분만 오므로). */
  readingMinutes?: number | null;
}

const LEVEL_STYLE: Record<string, string> = {
  입문: 'bg-brand-50 text-brand-700',
  중급: 'bg-blue-50 text-blue-700',
  고급: 'bg-violet-50 text-violet-700',
};

/**
 * 한눈 해설: AI 요약 위에 난이도·읽는 시간·키워드·추천 대상을 보여준다.
 * 해설이 없는 기사(마이그레이션 전, 해설 생성 실패)는 읽는 시간만 보여주고, 그것도 없으면 아무것도 그리지 않는다.
 */
export default function ArticleInsightPanel({
  insight: rawInsight,
  content,
  readingMinutes,
}: ArticleInsightPanelProps) {
  const insight = normalizeInsight(rawInsight);
  const minutes = readingMinutes !== undefined ? readingMinutes : estimateReadingMinutes(content);
  if (!insight && !minutes) return null;

  return (
    <div className="not-prose mb-5 space-y-3 border-b border-gray-200 pb-5">
      <div className="flex flex-wrap items-center gap-2 text-xs">
        {insight && (
          <span
            className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 font-semibold ${LEVEL_STYLE[insight.level]}`}
          >
            <Gauge className="h-3.5 w-3.5" />
            {insight.level}
          </span>
        )}
        {minutes && (
          <span className="inline-flex items-center gap-1 rounded-full bg-white px-2.5 py-1 font-medium text-gray-600">
            <Clock className="h-3.5 w-3.5" />
            원문 약 {minutes}분
          </span>
        )}
        {insight?.keywords.map((keyword) => (
          <Link
            key={keyword}
            href={`/articles?search=${encodeURIComponent(keyword)}`}
            className="rounded-full border border-gray-200 bg-white px-2.5 py-1 text-gray-600 transition-colors hover:border-brand-300 hover:text-brand-700"
          >
            #{keyword}
          </Link>
        ))}
      </div>
      {insight && (
        <p className="flex items-start gap-1.5 text-sm leading-relaxed text-gray-700" style={{ wordBreak: 'keep-all' }}>
          <UserRound className="mt-0.5 h-4 w-4 shrink-0 text-brand-600" />
          <span>
            <span className="font-semibold text-gray-900">이런 분께 추천해요 </span>
            {insight.audience}
          </span>
        </p>
      )}
    </div>
  );
}
