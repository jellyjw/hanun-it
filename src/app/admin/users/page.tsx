import Link from 'next/link';
import { redirect } from 'next/navigation';
import { isAdminRequest } from '@/lib/admin';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { createServiceClient, filterMembers, listAllMembers, PROVIDER_LABELS, type Member } from '@/lib/admin-members';

const PER_PAGE = 20;

type Props = {
  searchParams: Promise<{ q?: string; page?: string }>;
};

function formatDate(iso: string | null) {
  if (!iso) return '-';
  return new Date(iso).toLocaleString('ko-KR', {
    timeZone: 'Asia/Seoul',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
  });
}

/** 현재 페이지 회원들의 댓글·좋아요 수와 뉴스레터 구독 여부 (한 페이지분만 조회) */
async function getActivity(service: NonNullable<ReturnType<typeof createServiceClient>>, members: Member[]) {
  const ids = members.map((m) => m.id);
  const emails = members.map((m) => m.email).filter(Boolean);
  if (ids.length === 0) return { comments: {}, likes: {}, subscribed: new Set<string>() };

  const [commentsRes, likesRes, newsletterRes] = await Promise.all([
    service.from('comments').select('user_id').in('user_id', ids),
    service.from('article_likes').select('user_id').in('user_id', ids),
    service.from('newsletter_subscriptions').select('email').eq('is_active', true).in('email', emails),
  ]);

  const tally = (rows: { user_id: string }[] | null) => {
    const counts: Record<string, number> = {};
    for (const r of rows ?? []) counts[r.user_id] = (counts[r.user_id] ?? 0) + 1;
    return counts;
  };

  return {
    comments: tally(commentsRes.data),
    likes: tally(likesRes.data),
    subscribed: new Set((newsletterRes.data ?? []).map((r) => r.email as string)),
  };
}

export default async function UsersPage({ searchParams }: Props) {
  if (!(await isAdminRequest())) redirect('/');
  const { q = '', page = '1' } = await searchParams;
  const service = createServiceClient();

  if (!service) {
    return (
      <div className="space-y-4">
        <h1 className="text-2xl font-bold">회원 관리</h1>
        <Card>
          <CardContent className="text-muted-foreground p-6 text-sm">
            회원 목록을 보려면 서버 환경 변수 <code>SUPABASE_SERVICE_ROLE_KEY</code>가 필요합니다.
          </CardContent>
        </Card>
      </div>
    );
  }

  const all = await listAllMembers(service);
  const result = filterMembers(all, q, parseInt(page, 10) || 1, PER_PAGE);
  const activity = await getActivity(service, result.items);

  const pageHref = (p: number) => {
    const params = new URLSearchParams();
    if (q) params.set('q', q);
    if (p > 1) params.set('page', String(p));
    const s = params.toString();
    return s ? `/admin/users?${s}` : '/admin/users';
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-bold">회원 관리</h1>
        <p className="text-muted-foreground text-sm">
          {q ? `검색 결과 ${result.total}명 / ` : ''}전체 {all.length.toLocaleString()}명
        </p>
      </div>

      <form action="/admin/users" className="flex gap-2">
        <input
          name="q"
          defaultValue={q}
          placeholder="이메일 또는 이름으로 검색"
          className="h-9 w-full max-w-sm rounded-md border bg-background px-3 text-sm"
        />
        <button type="submit" className="bg-primary text-primary-foreground h-9 rounded-md px-4 text-sm font-medium">
          검색
        </button>
      </form>

      <Card>
        <CardContent className="p-0">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="bg-muted/50 border-b text-left">
                  <th className="px-4 py-3 font-medium">이메일</th>
                  <th className="px-4 py-3 font-medium">이름</th>
                  <th className="px-4 py-3 font-medium">가입 경로</th>
                  <th className="px-4 py-3 font-medium">가입일</th>
                  <th className="px-4 py-3 font-medium">마지막 로그인</th>
                  <th className="px-4 py-3 text-right font-medium">댓글</th>
                  <th className="px-4 py-3 text-right font-medium">좋아요</th>
                  <th className="px-4 py-3 font-medium">상태</th>
                </tr>
              </thead>
              <tbody>
                {result.items.length === 0 ? (
                  <tr>
                    <td colSpan={8} className="text-muted-foreground px-4 py-8 text-center">
                      {q ? '검색 결과가 없습니다.' : '가입한 회원이 없습니다.'}
                    </td>
                  </tr>
                ) : (
                  result.items.map((m) => (
                    <tr key={m.id} className="border-b last:border-0">
                      <td className="px-4 py-3 font-medium">{m.email || '(이메일 없음)'}</td>
                      <td className="px-4 py-3">{m.name ?? '-'}</td>
                      <td className="px-4 py-3">{PROVIDER_LABELS[m.provider] ?? m.provider}</td>
                      <td className="text-muted-foreground whitespace-nowrap px-4 py-3">{formatDate(m.createdAt)}</td>
                      <td className="text-muted-foreground whitespace-nowrap px-4 py-3">
                        {formatDate(m.lastSignInAt)}
                      </td>
                      <td className="px-4 py-3 text-right">{activity.comments[m.id] ?? 0}</td>
                      <td className="px-4 py-3 text-right">{activity.likes[m.id] ?? 0}</td>
                      <td className="px-4 py-3">
                        <div className="flex flex-wrap gap-1">
                          {!m.emailConfirmed && (
                            <Badge variant="destructive-medium" size="sm" showIcon={false}>
                              미인증
                            </Badge>
                          )}
                          {activity.subscribed.has(m.email) && (
                            <Badge variant="success-medium" size="sm" showIcon={false}>
                              뉴스레터
                            </Badge>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>

      {result.totalPages > 1 && (
        <div className="flex items-center justify-center gap-3 text-sm">
          {result.page > 1 ? (
            <Link href={pageHref(result.page - 1)} className="hover:bg-accent rounded-md border px-3 py-1.5">
              이전
            </Link>
          ) : (
            <span className="text-muted-foreground rounded-md border px-3 py-1.5 opacity-50">이전</span>
          )}
          <span className="text-muted-foreground">
            {result.page} / {result.totalPages}
          </span>
          {result.page < result.totalPages ? (
            <Link href={pageHref(result.page + 1)} className="hover:bg-accent rounded-md border px-3 py-1.5">
              다음
            </Link>
          ) : (
            <span className="text-muted-foreground rounded-md border px-3 py-1.5 opacity-50">다음</span>
          )}
        </div>
      )}
    </div>
  );
}
