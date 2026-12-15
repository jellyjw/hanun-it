'use client';

import { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import type { FeedHealth, FeedHealthStatus } from '@/lib/rss/parser';

const STATUS_LABEL: Record<
  FeedHealthStatus,
  { label: string; variant: 'destructive-medium' | 'warning-medium' | 'success-medium' }
> = {
  error: { label: '읽기 실패', variant: 'destructive-medium' },
  empty: { label: '글 없음', variant: 'warning-medium' },
  stale: { label: '6개월+ 멈춤', variant: 'warning-medium' },
  ok: { label: '정상', variant: 'success-medium' },
};

/** 실제 수집 목록(RSS_SOURCES)의 피드를 지금 읽어 보고 결과를 보여준다. */
export default function FeedHealthCard() {
  const [results, setResults] = useState<FeedHealth[] | null>(null);
  const [checkedAt, setCheckedAt] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function runCheck() {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch('/api/admin/sources/health');
      const data = await res.json();
      if (!data.success) throw new Error(data.error || '점검 실패');
      setResults(data.results);
      setCheckedAt(data.checkedAt);
    } catch (e) {
      setError(e instanceof Error ? e.message : '점검 실패');
    } finally {
      setLoading(false);
    }
  }

  const problemCount = results?.filter((r) => r.status !== 'ok').length ?? 0;

  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between space-y-0">
        <div>
          <CardTitle className="text-base">피드 상태 점검</CardTitle>
          <p className="text-muted-foreground mt-1 text-sm">
            수집 목록의 RSS를 지금 읽어 보고, 실패하거나 오래 멈춘 피드를 보여줍니다. (30초 정도 걸려요)
          </p>
        </div>
        <Button onClick={runCheck} disabled={loading}>
          {loading ? '점검 중...' : '점검하기'}
        </Button>
      </CardHeader>
      {(results || error) && (
        <CardContent className="p-0">
          {error && <p className="text-destructive px-6 pb-4 text-sm">{error}</p>}
          {results && (
            <>
              <p className="text-muted-foreground px-6 pb-3 text-sm">
                {results.length}개 중 문제 {problemCount}개
                {checkedAt && ` · ${new Date(checkedAt).toLocaleString('ko-KR')}`}
              </p>
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="bg-muted/50 border-b">
                      <th className="px-4 py-3 text-left font-medium">이름</th>
                      <th className="px-4 py-3 text-left font-medium">상태</th>
                      <th className="px-4 py-3 text-left font-medium">최근 글</th>
                      <th className="px-4 py-3 text-right font-medium">피드 글 수</th>
                      <th className="px-4 py-3 text-left font-medium">오류 / URL</th>
                    </tr>
                  </thead>
                  <tbody>
                    {results.map((r) => (
                      <tr key={r.url} className="border-b last:border-0">
                        <td className="px-4 py-3 font-medium">
                          {r.name}
                          <span className="text-muted-foreground ml-1 text-xs">{r.isDomestic ? '국내' : '해외'}</span>
                        </td>
                        <td className="px-4 py-3">
                          <Badge variant={STATUS_LABEL[r.status].variant} size="sm" showIcon={false}>
                            {STATUS_LABEL[r.status].label}
                          </Badge>
                        </td>
                        <td className="whitespace-nowrap px-4 py-3">
                          {r.latestPubDate ? new Date(r.latestPubDate).toLocaleDateString('ko-KR') : '-'}
                        </td>
                        <td className="px-4 py-3 text-right">{r.itemCount}</td>
                        <td
                          className="text-muted-foreground max-w-[320px] truncate px-4 py-3 text-xs"
                          title={r.error ?? r.url}
                        >
                          {r.error ?? r.url}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </>
          )}
        </CardContent>
      )}
    </Card>
  );
}
