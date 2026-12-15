'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import {
  categoryLabel,
  MIN_AD_TEXT_LENGTH,
  MIN_INDEXABLE_TEXT_LENGTH,
  type PostCategory,
  type PostStatus,
} from '@/lib/posts';

interface PostRow {
  id: string;
  slug: string;
  title: string;
  category: PostCategory;
  series: string | null;
  tags: string[];
  status: PostStatus;
  published_at: string | null;
  updated_at: string;
  textLength: number;
}

export default function AdminPostsPage() {
  const router = useRouter();
  const [posts, setPosts] = useState<PostRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [creating, setCreating] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetch('/api/admin/posts')
      .then((res) => res.json())
      .then((data) => (data.success ? setPosts(data.posts) : setError(data.error)))
      .catch(() => setError('목록을 불러오지 못했습니다.'))
      .finally(() => setLoading(false));
  }, []);

  async function createPost() {
    setCreating(true);
    setError(null);
    try {
      const res = await fetch('/api/admin/posts', { method: 'POST' });
      const data = await res.json();
      if (!data.success) throw new Error(data.error);
      router.push(`/admin/posts/${data.id}`);
    } catch (e) {
      setError(e instanceof Error ? e.message : '만들지 못했습니다.');
      setCreating(false);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold">게시판 글</h1>
          <p className="text-muted-foreground mt-1 text-sm">
            공지사항·에디터 생각·업데이트 로그를 쓰면 /board에 공개됩니다. 공백 빼고 {MIN_INDEXABLE_TEXT_LENGTH}자
            이상이면 검색에 노출되고, {MIN_AD_TEXT_LENGTH}자 이상이면 광고가 붙어요.
          </p>
        </div>
        <Button onClick={createPost} disabled={creating}>
          {creating ? '여는 중...' : '새 글 쓰기'}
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
          ) : posts.length === 0 ? (
            <p className="text-muted-foreground p-6 text-sm">아직 쓴 글이 없어요.</p>
          ) : (
            <table className="w-full text-sm">
              <thead>
                <tr className="bg-muted/50 border-b">
                  <th className="px-4 py-3 text-left font-medium">제목</th>
                  <th className="px-4 py-3 text-left font-medium">상태</th>
                  <th className="hidden px-4 py-3 text-right font-medium sm:table-cell">글자 수</th>
                  <th className="hidden px-4 py-3 text-left font-medium sm:table-cell">공개일</th>
                </tr>
              </thead>
              <tbody>
                {posts.map((post) => (
                  <tr key={post.id} className="border-b last:border-0">
                    <td className="px-4 py-3">
                      <Link href={`/admin/posts/${post.id}`} className="font-medium hover:underline">
                        {post.title || '(제목 없음)'}
                      </Link>
                      <p className="text-muted-foreground mt-0.5 text-xs">
                        {categoryLabel(post.category)} · /board/{post.slug}
                        {post.series ? ` · 시리즈: ${post.series}` : ''}
                      </p>
                    </td>
                    <td className="px-4 py-3">
                      <Badge
                        variant={post.status === 'published' ? 'success-medium' : 'secondary'}
                        size="sm"
                        showIcon={false}
                      >
                        {post.status === 'published' ? '공개' : '임시저장'}
                      </Badge>
                    </td>
                    <td className="hidden px-4 py-3 text-right sm:table-cell">{post.textLength.toLocaleString()}</td>
                    <td className="hidden px-4 py-3 sm:table-cell">
                      {post.published_at ? new Date(post.published_at).toLocaleDateString('ko-KR') : '-'}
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
