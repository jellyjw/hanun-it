'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';

interface PickRow {
  id: string;
  slug: string;
  title: string;
  status: 'draft' | 'published';
  published_at: string | null;
  updated_at: string;
  itemCount: number;
}

export default function AdminPicksPage() {
  const router = useRouter();
  const [picks, setPicks] = useState<PickRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [creating, setCreating] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetch('/api/admin/picks')
      .then((res) => res.json())
      .then((data) => (data.success ? setPicks(data.picks) : setError(data.error)))
      .catch(() => setError('목록을 불러오지 못했습니다.'))
      .finally(() => setLoading(false));
  }, []);

  async function createThisWeek() {
    setCreating(true);
    setError(null);
    try {
      const res = await fetch('/api/admin/picks', { method: 'POST', body: '{}' });
      const data = await res.json();
      if (!data.success) throw new Error(data.error);
      router.push(`/admin/picks/${data.id}`);
    } catch (e) {
      setError(e instanceof Error ? e.message : '만들지 못했습니다.');
      setCreating(false);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">이번 주 한눈 픽</h1>
          <p className="text-muted-foreground mt-1 text-sm">
            매주 읽을 만한 글을 골라 추천 이유를 직접 씁니다. 공개하면 /picks 페이지와 월요일 뉴스레터에 실립니다.
          </p>
        </div>
        <Button onClick={createThisWeek} disabled={creating}>
          {creating ? '여는 중...' : '이번 주 픽 쓰기'}
        </Button>
      </div>

      {error && (
        <Card>
          <CardContent className="text-destructive py-4 text-sm">{error}</CardContent>
        </Card>
      )}

      <Card>
        <CardContent className="p-0">
          {loading ? (
            <p className="text-muted-foreground p-6 text-sm">불러오는 중...</p>
          ) : picks.length === 0 ? (
            <p className="text-muted-foreground p-6 text-sm">아직 작성한 픽이 없어요.</p>
          ) : (
            <table className="w-full text-sm">
              <thead>
                <tr className="bg-muted/50 border-b">
                  <th className="px-4 py-3 text-left font-medium">제목</th>
                  <th className="px-4 py-3 text-left font-medium">상태</th>
                  <th className="px-4 py-3 text-right font-medium">글 수</th>
                  <th className="px-4 py-3 text-left font-medium">공개일</th>
                </tr>
              </thead>
              <tbody>
                {picks.map((pick) => (
                  <tr key={pick.id} className="border-b last:border-0">
                    <td className="px-4 py-3">
                      <Link href={`/admin/picks/${pick.id}`} className="font-medium hover:underline">
                        {pick.title}
                      </Link>
                      <span className="text-muted-foreground ml-2 text-xs">{pick.slug}</span>
                    </td>
                    <td className="px-4 py-3">
                      <Badge
                        variant={pick.status === 'published' ? 'success-medium' : 'secondary'}
                        size="sm"
                        showIcon={false}
                      >
                        {pick.status === 'published' ? '공개' : '초안'}
                      </Badge>
                    </td>
                    <td className="px-4 py-3 text-right">{pick.itemCount}</td>
                    <td className="px-4 py-3">
                      {pick.published_at ? new Date(pick.published_at).toLocaleDateString('ko-KR') : '-'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
