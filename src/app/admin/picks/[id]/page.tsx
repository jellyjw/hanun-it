'use client';

import { use, useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ArrowDown, ArrowUp, ExternalLink, Plus, Search, Sparkles, X } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Badge } from '@/components/ui/badge';
import {
  MAX_COMMENT_LENGTH,
  MAX_INTRO_LENGTH,
  MAX_PICK_ITEMS,
  validateForPublish,
  type PickArticle,
  type PickWithArticles,
} from '@/lib/picks';

interface SearchArticle {
  id: string;
  title: string;
  source_name: string;
  pub_date: string;
  view_count?: number;
  is_domestic: boolean;
}

interface Entry {
  article: Pick<PickArticle, 'id' | 'title' | 'source_name' | 'pub_date'> & { summary?: string | null };
  comment: string;
}

export default function PickEditorPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const router = useRouter();

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<{ type: 'ok' | 'error'; text: string } | null>(null);

  const [title, setTitle] = useState('');
  const [intro, setIntro] = useState('');
  const [slug, setSlug] = useState('');
  const [status, setStatus] = useState<'draft' | 'published'>('draft');
  const [entries, setEntries] = useState<Entry[]>([]);

  const [query, setQuery] = useState('');
  const [results, setResults] = useState<SearchArticle[]>([]);
  const [resultLabel, setResultLabel] = useState('이번 주 많이 읽힌 글');
  const [searching, setSearching] = useState(false);
  const [drafting, setDrafting] = useState(false);
  const [fromAiDraft, setFromAiDraft] = useState(false);

  function applyPick(pick: PickWithArticles) {
    setTitle(pick.title);
    setIntro(pick.intro);
    setSlug(pick.slug);
    setStatus(pick.status);
    setEntries(pick.entries.map((e) => ({ article: e.article, comment: e.comment })));
  }

  useEffect(() => {
    fetch(`/api/admin/picks/${id}`)
      .then((res) => res.json())
      .then((data) => {
        if (data.success) applyPick(data.pick);
        else setMessage({ type: 'error', text: data.error });
      })
      .finally(() => setLoading(false));
    searchArticles('');
  }, [id]);

  async function searchArticles(q: string) {
    setSearching(true);
    const params = q.trim()
      ? `searchValue=${encodeURIComponent(q.trim())}&sort=latest&limit=15`
      : 'category=weekly&sort=popular&limit=15';
    setResultLabel(q.trim() ? `"${q.trim()}" 검색 결과` : '이번 주 많이 읽힌 글');
    try {
      const data = await fetch(`/api/articles?${params}`).then((res) => res.json());
      setResults(data.articles ?? []);
    } finally {
      setSearching(false);
    }
  }

  async function makeAiDraft() {
    if (entries.length > 0 && !confirm('지금 고른 글과 여는 글을 AI 초안으로 바꿀까요?')) return;
    setDrafting(true);
    setMessage(null);
    try {
      const data = await fetch(`/api/admin/picks/${id}/draft`, { method: 'POST' }).then((res) => res.json());
      if (!data.success) throw new Error(data.error);
      setIntro(data.intro || intro);
      setEntries(data.entries.filter((e: Entry) => e.article));
      setFromAiDraft(true);
      setMessage({
        type: 'ok',
        text: `이번 주 후보 ${data.candidateCount}개 중에서 AI가 고른 초안이에요. 읽고 다듬은 뒤 저장·공개해 주세요.`,
      });
    } catch (e) {
      setMessage({ type: 'error', text: e instanceof Error ? e.message : 'AI 초안을 만들지 못했어요.' });
    } finally {
      setDrafting(false);
    }
  }

  function addArticle(article: SearchArticle) {
    if (entries.length >= MAX_PICK_ITEMS || entries.some((e) => e.article.id === article.id)) return;
    setEntries([...entries, { article, comment: '' }]);
  }

  function move(index: number, delta: number) {
    const next = [...entries];
    const target = index + delta;
    if (target < 0 || target >= next.length) return;
    [next[index], next[target]] = [next[target], next[index]];
    setEntries(next);
  }

  async function save(action?: 'publish' | 'unpublish') {
    if (action === 'publish') {
      const problem = validateForPublish({
        title,
        intro,
        items: entries.map((e) => ({ article_id: e.article.id, comment: e.comment })),
      });
      if (problem) {
        setMessage({ type: 'error', text: problem });
        return;
      }
    }
    setSaving(true);
    setMessage(null);
    try {
      const res = await fetch(`/api/admin/picks/${id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title,
          intro,
          slug,
          items: entries.map((e) => ({ article_id: e.article.id, comment: e.comment })),
          action,
        }),
      });
      const data = await res.json();
      if (!data.success) throw new Error(data.error);
      applyPick(data.pick);
      setMessage({
        type: 'ok',
        text: action === 'publish' ? '공개했어요.' : action === 'unpublish' ? '공개를 취소했어요.' : '저장했어요.',
      });
    } catch (e) {
      setMessage({ type: 'error', text: e instanceof Error ? e.message : '저장하지 못했습니다.' });
    } finally {
      setSaving(false);
    }
  }

  async function remove() {
    if (!confirm('이 픽을 삭제할까요? 되돌릴 수 없어요.')) return;
    const data = await fetch(`/api/admin/picks/${id}`, { method: 'DELETE' }).then((res) => res.json());
    if (data.success) router.push('/admin/picks');
    else setMessage({ type: 'error', text: data.error });
  }

  if (loading) return <p className="text-muted-foreground py-20 text-center">불러오는 중...</p>;

  const pickedIds = new Set(entries.map((e) => e.article.id));

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <Link href="/admin/picks" className="text-muted-foreground text-sm hover:underline">
            &larr; 한눈 픽 목록
          </Link>
          <div className="mt-1 flex items-center gap-2">
            <h1 className="text-2xl font-bold">픽 편집</h1>
            <Badge variant={status === 'published' ? 'success-medium' : 'secondary'} size="sm" showIcon={false}>
              {status === 'published' ? '공개 중' : '초안'}
            </Badge>
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          {status === 'published' && (
            <Link href={`/picks/${slug}`} target="_blank">
              <Button variant="outline">
                공개 페이지 <ExternalLink className="ml-1 h-4 w-4" />
              </Button>
            </Link>
          )}
          <Button variant="outline" onClick={makeAiDraft} disabled={drafting || saving}>
            <Sparkles className="mr-1 h-4 w-4" />
            {drafting ? 'AI가 고르는 중...' : 'AI 초안 만들기'}
          </Button>
          <Button variant="outline" onClick={() => save()} disabled={saving}>
            저장
          </Button>
          {status === 'published' ? (
            <Button variant="outline" onClick={() => save('unpublish')} disabled={saving}>
              공개 취소
            </Button>
          ) : (
            <Button onClick={() => save('publish')} disabled={saving}>
              공개하기
            </Button>
          )}
        </div>
      </div>

      {fromAiDraft && (
        <p className="rounded-lg bg-amber-50 px-4 py-3 text-sm text-amber-800">
          AI 초안은 출발점이에요. 추천 이유를 내 말투로 고치거나 한 줄이라도 경험을 보태면 한눈IT만의 글이 됩니다.
        </p>
      )}

      {message && (
        <p className={message.type === 'ok' ? 'text-sm text-emerald-600' : 'text-destructive text-sm'}>
          {message.text}
        </p>
      )}

      <div className="grid gap-6 lg:grid-cols-[1fr_380px]">
        <div className="space-y-6">
          <Card>
            <CardContent className="space-y-4 pt-6">
              <div className="grid gap-3 sm:grid-cols-[1fr_180px]">
                <label className="space-y-1 text-sm font-medium">
                  제목
                  <Input value={title} onChange={(e) => setTitle(e.target.value)} />
                </label>
                <label className="space-y-1 text-sm font-medium">
                  주소
                  <Input value={slug} onChange={(e) => setSlug(e.target.value)} />
                </label>
              </div>
              <label className="block space-y-1 text-sm font-medium">
                여는 글 <span className="text-muted-foreground font-normal">(이번 주 흐름, 고른 기준 등)</span>
                <Textarea
                  rows={4}
                  maxLength={MAX_INTRO_LENGTH}
                  value={intro}
                  onChange={(e) => setIntro(e.target.value)}
                  placeholder="이번 주에는 대규모 서비스의 장애 대응기와 LLM을 실서비스에 붙인 경험담이 많았어요..."
                />
              </label>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="text-base">
                고른 글 {entries.length}/{MAX_PICK_ITEMS}
                <span className="text-muted-foreground ml-2 text-xs font-normal">
                  공개하려면 3개 이상, 글마다 추천 이유 20자 이상
                </span>
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              {entries.length === 0 && (
                <p className="text-muted-foreground text-sm">오른쪽에서 글을 골라 추가하세요.</p>
              )}
              {entries.map((entry, index) => (
                <div key={entry.article.id} className="rounded-lg border p-4">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <p className="text-muted-foreground text-xs">
                        {index + 1}. {entry.article.source_name}
                      </p>
                      <Link
                        href={`/articles/${entry.article.id}`}
                        target="_blank"
                        className="font-medium hover:underline"
                      >
                        {entry.article.title}
                      </Link>
                    </div>
                    <div className="flex shrink-0 gap-1">
                      <Button variant="ghost" size="sm" onClick={() => move(index, -1)} aria-label="위로">
                        <ArrowUp className="h-4 w-4" />
                      </Button>
                      <Button variant="ghost" size="sm" onClick={() => move(index, 1)} aria-label="아래로">
                        <ArrowDown className="h-4 w-4" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => setEntries(entries.filter((_, i) => i !== index))}
                        aria-label="빼기"
                      >
                        <X className="h-4 w-4" />
                      </Button>
                    </div>
                  </div>
                  {entry.article.summary && (
                    <p className="text-muted-foreground mt-2 line-clamp-2 text-xs">{entry.article.summary}</p>
                  )}
                  <Textarea
                    className="mt-3"
                    rows={3}
                    maxLength={MAX_COMMENT_LENGTH}
                    value={entry.comment}
                    placeholder="왜 읽을 만한지, 누구에게 도움이 되는지 직접 써 주세요."
                    onChange={(e) =>
                      setEntries(entries.map((it, i) => (i === index ? { ...it, comment: e.target.value } : it)))
                    }
                  />
                  <p className="text-muted-foreground mt-1 text-right text-xs">
                    {entry.comment.trim().length}/{MAX_COMMENT_LENGTH}
                  </p>
                </div>
              ))}
            </CardContent>
          </Card>

          <Button variant="ghost" className="text-destructive" onClick={remove}>
            이 픽 삭제
          </Button>
        </div>

        <Card className="h-fit lg:sticky lg:top-6">
          <CardHeader>
            <CardTitle className="text-base">글 찾기</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <form
              className="flex gap-2"
              onSubmit={(e) => {
                e.preventDefault();
                searchArticles(query);
              }}
            >
              <Input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="제목·출처로 검색" />
              <Button type="submit" variant="outline" size="sm" disabled={searching} aria-label="검색">
                <Search className="h-4 w-4" />
              </Button>
            </form>
            <p className="text-muted-foreground text-xs">{searching ? '찾는 중...' : resultLabel}</p>
            <ul className="max-h-[60vh] space-y-1 overflow-y-auto">
              {results.map((article) => (
                <li
                  key={article.id}
                  className="hover:bg-muted/50 flex items-start justify-between gap-2 rounded-md p-2"
                >
                  <div className="min-w-0">
                    <p className="line-clamp-2 text-sm">{article.title}</p>
                    <p className="text-muted-foreground text-xs">
                      {article.source_name} · {new Date(article.pub_date).toLocaleDateString('ko-KR')}
                      {article.view_count ? ` · 조회 ${article.view_count}` : ''}
                    </p>
                  </div>
                  <Button
                    variant="ghost"
                    size="sm"
                    disabled={pickedIds.has(article.id) || entries.length >= MAX_PICK_ITEMS}
                    onClick={() => addArticle(article)}
                    aria-label="추가"
                  >
                    <Plus className="h-4 w-4" />
                  </Button>
                </li>
              ))}
            </ul>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
