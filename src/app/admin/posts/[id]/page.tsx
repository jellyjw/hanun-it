'use client';

import '@/app/board/post-content.css';
import { use, useCallback, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ExternalLink } from 'lucide-react';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Badge } from '@/components/ui/badge';
import {
  MAX_SUMMARY_LENGTH,
  MAX_TAGS,
  POST_CATEGORIES,
  MIN_AD_TEXT_LENGTH,
  MIN_INDEXABLE_TEXT_LENGTH,
  readingMinutes,
  textLength,
  validateForPublish,
  type Post,
  type PostCategory,
  type PostStatus,
} from '@/lib/posts';

interface Draft {
  category: PostCategory;
  title: string;
  slug: string;
  summary: string;
  content: string;
  tags: string;
  series: string;
  cover_image: string;
  author_name: string;
}

function toDraft(post: Post): Draft {
  return {
    category: post.category ?? 'thoughts',
    title: post.title,
    slug: post.slug,
    summary: post.summary,
    content: post.content,
    tags: post.tags.join(', '),
    series: post.series ?? '',
    cover_image: post.cover_image ?? '',
    author_name: post.author_name,
  };
}

/** 툴바 버튼: 선택한 글자를 앞뒤로 감싸거나, 줄 앞에 기호를 붙인다. */
const TOOLBAR: { label: string; title: string; before: string; after?: string; line?: boolean; placeholder: string }[] =
  [
    { label: 'H2', title: '큰 제목', before: '## ', line: true, placeholder: '제목' },
    { label: 'H3', title: '작은 제목', before: '### ', line: true, placeholder: '제목' },
    { label: 'B', title: '굵게', before: '**', after: '**', placeholder: '굵은 글씨' },
    { label: '“ ”', title: '인용', before: '> ', line: true, placeholder: '인용문' },
    { label: '• 목록', title: '목록', before: '- ', line: true, placeholder: '항목' },
    { label: '</>', title: '코드 블록', before: '```ts\n', after: '\n```', placeholder: 'code' },
    { label: '링크', title: '링크', before: '[', after: '](https://)', placeholder: '링크 글자' },
    { label: '이미지', title: '이미지 주소 넣기', before: '![', after: '](https://)', placeholder: '이미지 설명' },
  ];

type ViewMode = 'write' | 'preview' | 'split';

export default function PostEditorPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const router = useRouter();
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<{ type: 'ok' | 'error'; text: string } | null>(null);
  const [status, setStatus] = useState<PostStatus>('draft');
  const [savedSlug, setSavedSlug] = useState('');
  const [draft, setDraft] = useState<Draft | null>(null);
  const [savedDraft, setSavedDraft] = useState<Draft | null>(null);
  const [seriesOptions, setSeriesOptions] = useState<string[]>([]);
  const [view, setView] = useState<ViewMode>('split');
  const [previewHtml, setPreviewHtml] = useState('');

  const dirty = draft !== null && savedDraft !== null && JSON.stringify(draft) !== JSON.stringify(savedDraft);

  function applyPost(post: Post) {
    const next = toDraft(post);
    setDraft(next);
    setSavedDraft(next);
    setStatus(post.status);
    setSavedSlug(post.slug);
  }

  useEffect(() => {
    // 좁은 화면에서는 작성/미리보기를 탭으로 나눈다.
    if (window.innerWidth < 1024) setView('write');
    Promise.all([
      fetch(`/api/admin/posts/${id}`).then((res) => res.json()),
      fetch('/api/admin/posts').then((res) => res.json()),
    ])
      .then(([postData, listData]) => {
        if (postData.success) applyPost(postData.post);
        else setMessage({ type: 'error', text: postData.error });
        if (listData.success) setSeriesOptions(listData.series);
      })
      .catch(() => setMessage({ type: 'error', text: '글을 불러오지 못했습니다.' }))
      .finally(() => setLoading(false));
  }, [id]);

  // 미리보기: 공개 화면과 같은 변환을 서버에서 거친다(입력을 멈추고 0.4초 뒤).
  const content = draft?.content ?? '';
  useEffect(() => {
    if (view === 'write') return;
    const timer = setTimeout(() => {
      fetch('/api/admin/posts/preview', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ content }),
      })
        .then((res) => res.json())
        .then((data) => data.success && setPreviewHtml(data.html))
        .catch(() => undefined);
    }, 400);
    return () => clearTimeout(timer);
  }, [content, view]);

  // 저장하지 않고 나가려 할 때 경고
  useEffect(() => {
    if (!dirty) return;
    const handler = (e: BeforeUnloadEvent) => {
      e.preventDefault();
    };
    window.addEventListener('beforeunload', handler);
    return () => window.removeEventListener('beforeunload', handler);
  }, [dirty]);

  const save = useCallback(
    async (action?: 'publish' | 'unpublish') => {
      if (!draft) return;
      if (action === 'publish') {
        const problem = validateForPublish(draft);
        if (problem) {
          setMessage({ type: 'error', text: problem });
          return;
        }
      }
      setSaving(true);
      setMessage(null);
      try {
        const res = await fetch(`/api/admin/posts/${id}`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ ...draft, action }),
        });
        const data = await res.json();
        if (!data.success) throw new Error(data.error);
        applyPost(data.post);
        const time = new Date().toLocaleTimeString('ko-KR', { hour: '2-digit', minute: '2-digit' });
        setMessage({
          type: 'ok',
          text:
            action === 'publish'
              ? '공개했어요.'
              : action === 'unpublish'
                ? '공개를 취소했어요. 이제 임시저장 상태예요.'
                : `${time}에 저장했어요.`,
        });
      } catch (e) {
        setMessage({ type: 'error', text: e instanceof Error ? e.message : '저장하지 못했습니다.' });
      } finally {
        setSaving(false);
      }
    },
    [draft, id],
  );

  // Ctrl/Cmd + S 로 저장
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 's') {
        e.preventDefault();
        if (!saving) save();
      }
    };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, [save, saving]);

  async function remove() {
    if (!window.confirm('이 글을 삭제할까요? 되돌릴 수 없어요.')) return;
    const res = await fetch(`/api/admin/posts/${id}`, { method: 'DELETE' });
    const data = await res.json();
    if (data.success) router.push('/admin/posts');
    else setMessage({ type: 'error', text: data.error });
  }

  function update<K extends keyof Draft>(key: K, value: Draft[K]) {
    setDraft((prev) => (prev ? { ...prev, [key]: value } : prev));
  }

  function applyToolbar(item: (typeof TOOLBAR)[number]) {
    const el = textareaRef.current;
    if (!el || !draft) return;
    const { selectionStart: start, selectionEnd: end, value } = el;
    const selected = value.slice(start, end) || item.placeholder;
    let insertAt = start;
    let prefix = item.before;
    if (item.line) {
      // 줄 맨 앞에 붙인다. 줄 중간이면 새 줄을 연다.
      const lineStart = value.lastIndexOf('\n', start - 1) + 1;
      if (start !== lineStart) prefix = `\n${prefix}`;
      insertAt = start;
    }
    const inserted = `${prefix}${selected}${item.after ?? ''}`;
    const next = value.slice(0, insertAt) + inserted + value.slice(end);
    update('content', next);
    requestAnimationFrame(() => {
      el.focus();
      const selStart = insertAt + prefix.length;
      el.setSelectionRange(selStart, selStart + selected.length);
    });
  }

  if (loading) return <p className="text-muted-foreground text-sm">불러오는 중...</p>;
  if (!draft) {
    return (
      <div className="space-y-4">
        <p className="text-destructive text-sm">{message?.text ?? '글을 찾을 수 없습니다.'}</p>
        <Link href="/admin/posts" className="text-sm underline">
          목록으로
        </Link>
      </div>
    );
  }

  const length = textLength(draft.content);
  const tagCount = draft.tags.split(',').filter((t) => t.trim()).length;

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <Link href="/admin/posts" className="text-muted-foreground text-sm hover:underline">
            ← 글 목록
          </Link>
          <Badge variant={status === 'published' ? 'success-medium' : 'secondary'} size="sm" showIcon={false}>
            {status === 'published' ? '공개 중' : '임시저장'}
          </Badge>
          {dirty && <span className="text-xs text-amber-600">저장하지 않은 변경이 있어요</span>}
        </div>
        <div className="flex flex-wrap gap-2">
          {status === 'published' && (
            <Button variant="outline" asChild>
              <Link href={`/board/${savedSlug}`} target="_blank">
                공개 글 보기 <ExternalLink className="ml-1 h-3.5 w-3.5" />
              </Link>
            </Button>
          )}
          <Button variant="outline" onClick={() => save()} disabled={saving}>
            {status === 'published' ? '저장' : '임시저장'}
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

      {message && (
        <p className={message.type === 'ok' ? 'text-sm text-emerald-600' : 'text-destructive text-sm'}>
          {message.text}
        </p>
      )}

      <div role="radiogroup" aria-label="분류" className="flex flex-wrap gap-2">
        {POST_CATEGORIES.map((c) => (
          <button
            key={c.value}
            type="button"
            role="radio"
            aria-checked={draft.category === c.value}
            onClick={() => update('category', c.value)}
            className={`rounded-full px-4 py-1.5 text-sm ${
              draft.category === c.value
                ? 'bg-gray-900 font-semibold text-white'
                : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
            }`}
          >
            {c.label}
          </button>
        ))}
      </div>

      <input
        value={draft.title}
        onChange={(e) => update('title', e.target.value)}
        placeholder="제목을 입력하세요"
        className="w-full border-0 bg-transparent text-3xl font-bold tracking-tight outline-none placeholder:text-gray-300"
      />

      <Card>
        <CardContent className="grid gap-4 pt-6 sm:grid-cols-2">
          <label className="space-y-1 text-sm font-medium">
            태그 <span className="text-muted-foreground font-normal">(쉼표로 구분, 최대 {MAX_TAGS}개)</span>
            <Input
              value={draft.tags}
              onChange={(e) => update('tags', e.target.value)}
              placeholder="회고, 프론트엔드, Next.js"
            />
            {tagCount > MAX_TAGS && <span className="text-xs text-amber-600">앞의 {MAX_TAGS}개만 저장돼요.</span>}
          </label>
          <label className="space-y-1 text-sm font-medium">
            시리즈 <span className="text-muted-foreground font-normal">(선택, 같은 이름끼리 묶여요)</span>
            <Input
              value={draft.series}
              onChange={(e) => update('series', e.target.value)}
              list="series-options"
              placeholder="예: 한눈IT 개발기"
            />
            <datalist id="series-options">
              {seriesOptions.map((name) => (
                <option key={name} value={name} />
              ))}
            </datalist>
          </label>
          <label className="space-y-1 text-sm font-medium">
            주소 <span className="text-muted-foreground font-normal">(hanun-it.com/board/…)</span>
            <Input value={draft.slug} onChange={(e) => update('slug', e.target.value)} placeholder="my-first-post" />
          </label>
          <label className="space-y-1 text-sm font-medium">
            글쓴이
            <Input value={draft.author_name} onChange={(e) => update('author_name', e.target.value)} />
          </label>
          <label className="space-y-1 text-sm font-medium sm:col-span-2">
            대표 이미지 주소 <span className="text-muted-foreground font-normal">(선택, https로 시작)</span>
            <Input
              value={draft.cover_image}
              onChange={(e) => update('cover_image', e.target.value)}
              placeholder="https://..."
            />
          </label>
          <label className="space-y-1 text-sm font-medium sm:col-span-2">
            요약{' '}
            <span className="text-muted-foreground font-normal">
              (목록과 검색 결과에 보여요. 비워 두면 본문 앞부분을 써요)
            </span>
            <Textarea
              rows={2}
              maxLength={MAX_SUMMARY_LENGTH}
              value={draft.summary}
              onChange={(e) => update('summary', e.target.value)}
            />
          </label>
        </CardContent>
      </Card>

      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap gap-1">
          {TOOLBAR.map((item) => (
            <Button
              key={item.title}
              type="button"
              variant="ghost"
              size="sm"
              title={item.title}
              onClick={() => applyToolbar(item)}
              disabled={view === 'preview'}
            >
              {item.label}
            </Button>
          ))}
        </div>
        <div className="flex gap-1 rounded-lg bg-gray-100 p-1 text-sm">
          {(
            [
              ['write', '작성'],
              ['split', '나란히'],
              ['preview', '미리보기'],
            ] as const
          ).map(([mode, label]) => (
            <button
              key={mode}
              type="button"
              onClick={() => setView(mode)}
              className={`rounded-md px-3 py-1 ${view === mode ? 'bg-white font-semibold shadow-sm' : 'text-gray-500'} ${mode === 'split' ? 'hidden lg:block' : ''}`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      <div className={view === 'split' ? 'grid gap-4 lg:grid-cols-2' : ''}>
        {view !== 'preview' && (
          <Textarea
            ref={textareaRef}
            value={draft.content}
            onChange={(e) => update('content', e.target.value)}
            placeholder={
              '마크다운으로 써 보세요.\n\n## 소제목\n본문은 그냥 쓰면 돼요. **굵게**, [링크](https://...), ```코드```'
            }
            className="min-h-[60vh] font-mono text-[15px] leading-relaxed"
          />
        )}
        {view !== 'write' && (
          <div className="min-h-[60vh] overflow-auto rounded-md border bg-white p-6">
            {draft.content.trim() ? (
              <div className="post-content" dangerouslySetInnerHTML={{ __html: previewHtml }} />
            ) : (
              <p className="text-muted-foreground text-sm">본문을 쓰면 여기에 공개 화면과 똑같이 보여요.</p>
            )}
          </div>
        )}
      </div>

      <div className="text-muted-foreground flex flex-wrap items-center gap-x-4 gap-y-1 text-xs">
        <span>
          공백 제외 {length.toLocaleString()}자 · 약 {readingMinutes(draft.content)}분
        </span>
        <span className={length >= MIN_INDEXABLE_TEXT_LENGTH ? 'text-emerald-600' : ''}>
          검색 노출 {length >= MIN_INDEXABLE_TEXT_LENGTH ? '✓' : `${MIN_INDEXABLE_TEXT_LENGTH}자부터`}
        </span>
        <span className={length >= MIN_AD_TEXT_LENGTH ? 'text-emerald-600' : ''}>
          광고 {length >= MIN_AD_TEXT_LENGTH ? '✓' : `${MIN_AD_TEXT_LENGTH}자부터`}
        </span>
        <span>Ctrl/⌘ + S 로 저장</span>
      </div>

      <Button variant="ghost" className="text-destructive" onClick={remove}>
        이 글 삭제
      </Button>
    </div>
  );
}
