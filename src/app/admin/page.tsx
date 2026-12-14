import { createClient } from '@/utils/supabase/server';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import { isAdminRequest } from '@/lib/admin';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import {
  createServiceClient,
  listAllMembers,
  PROVIDER_LABELS,
  summarizeMembers,
  type Member,
  type MemberSummary,
} from '@/lib/admin-members';

async function getMemberStats(): Promise<{ summary: MemberSummary; recent: Member[] } | null> {
  const service = createServiceClient();
  if (!service) return null;
  try {
    const members = await listAllMembers(service);
    return { summary: summarizeMembers(members), recent: members.slice(0, 5) };
  } catch (error) {
    console.error('회원 통계 조회 실패:', error);
    return null;
  }
}

async function getDashboardStats() {
  // newsletter_subscriptions는 RLS로 "본인 구독만" 보이므로 관리자 화면은 서비스 키로 읽는다.
  const supabase = createServiceClient() ?? (await createClient());

  const today = new Date();
  today.setHours(0, 0, 0, 0);

  // 모든 독립 쿼리 병렬 실행
  const [articlesRes, subscribersTotalRes, todayArticlesRes, subscribersRes, recentRes, topRes] = await Promise.all([
    supabase.from('articles').select('id', { count: 'exact', head: true }),
    supabase.from('newsletter_subscriptions').select('id', { count: 'exact', head: true }),
    supabase.from('articles').select('id', { count: 'exact', head: true }).gte('pub_date', today.toISOString()),
    supabase.from('newsletter_subscriptions').select('id', { count: 'exact', head: true }).eq('is_active', true),
    supabase
      .from('articles')
      .select('id, title, source_name, pub_date, view_count')
      .order('pub_date', { ascending: false })
      .limit(10),
    supabase
      .from('articles')
      .select('id, title, source_name, view_count')
      .order('view_count', { ascending: false })
      .limit(5),
  ]);

  return {
    totalArticles: articlesRes.count ?? 0,
    totalSubscribers: subscribersTotalRes.count ?? 0,
    todayArticles: todayArticlesRes.count ?? 0,
    activeSubscribers: subscribersRes.count ?? 0,
    recentArticles: recentRes.data ?? [],
    topArticles: topRes.data ?? [],
  };
}

export default async function AdminDashboard() {
  if (!(await isAdminRequest())) redirect('/');
  const [stats, members] = await Promise.all([getDashboardStats(), getMemberStats()]);

  const statCards = [
    { label: '전체 아티클', value: stats.totalArticles.toLocaleString(), color: 'text-blue-600' },
    { label: '오늘 수집', value: stats.todayArticles.toLocaleString(), color: 'text-green-600' },
    {
      label: '뉴스레터 구독자 (활성/전체)',
      value: `${stats.activeSubscribers.toLocaleString()} / ${stats.totalSubscribers.toLocaleString()}`,
      color: 'text-amber-600',
    },
  ];

  const memberCards = members
    ? [
        { label: '전체 회원', value: members.summary.total },
        { label: '최근 7일 신규', value: members.summary.newLast7Days },
        { label: '최근 30일 신규', value: members.summary.newLast30Days },
        { label: '최근 7일 로그인', value: members.summary.activeLast7Days },
      ]
    : [];

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold">대시보드</h1>

      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-semibold">회원</h2>
          <Link href="/admin/users" className="text-primary text-sm hover:underline">
            회원 목록 보기
          </Link>
        </div>
        {members ? (
          <>
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {memberCards.map((card) => (
                <Card key={card.label}>
                  <CardHeader className="pb-2">
                    <CardTitle className="text-muted-foreground text-sm font-medium">{card.label}</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <p className="text-2xl font-bold text-purple-600">{card.value.toLocaleString()}명</p>
                  </CardContent>
                </Card>
              ))}
            </div>
            <div className="grid gap-6 lg:grid-cols-2">
              <Card>
                <CardHeader>
                  <CardTitle className="text-base">최근 가입 회원</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-3">
                    {members.recent.length === 0 && (
                      <p className="text-muted-foreground text-sm">아직 회원이 없습니다.</p>
                    )}
                    {members.recent.map((m) => (
                      <div key={m.id} className="flex items-center justify-between gap-2 text-sm">
                        <p className="min-w-0 flex-1 truncate font-medium">{m.email}</p>
                        <span className="text-muted-foreground shrink-0 text-xs">
                          {PROVIDER_LABELS[m.provider] ?? m.provider} &middot;{' '}
                          {new Date(m.createdAt).toLocaleDateString('ko-KR', { timeZone: 'Asia/Seoul' })}
                        </span>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>
              <Card>
                <CardHeader>
                  <CardTitle className="text-base">가입 경로</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-3">
                    {members.summary.byProvider.map((p) => (
                      <div key={p.provider} className="flex items-center justify-between text-sm">
                        <span>{PROVIDER_LABELS[p.provider] ?? p.provider}</span>
                        <span className="font-medium">{p.count.toLocaleString()}명</span>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            </div>
          </>
        ) : (
          <Card>
            <CardContent className="text-muted-foreground p-6 text-sm">
              회원 통계를 불러오지 못했습니다. 서버 환경 변수 <code>SUPABASE_SERVICE_ROLE_KEY</code>를 확인해 주세요.
            </CardContent>
          </Card>
        )}
      </section>

      <h2 className="text-lg font-semibold">콘텐츠</h2>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {statCards.map((stat) => (
          <Card key={stat.label}>
            <CardHeader className="pb-2">
              <CardTitle className="text-muted-foreground text-sm font-medium">{stat.label}</CardTitle>
            </CardHeader>
            <CardContent>
              <p className={`text-2xl font-bold ${stat.color}`}>{stat.value}</p>
            </CardContent>
          </Card>
        ))}
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="text-base">최근 수집된 아티클</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {stats.recentArticles.map((article) => (
                <div key={article.id} className="flex items-start justify-between gap-2 text-sm">
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-medium">{article.title}</p>
                    <p className="text-muted-foreground text-xs">
                      {article.source_name} &middot; {new Date(article.pub_date).toLocaleDateString('ko-KR')}
                    </p>
                  </div>
                  <span className="text-muted-foreground shrink-0 text-xs">
                    {article.view_count?.toLocaleString() ?? 0}회
                  </span>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-base">인기 아티클 (조회수 TOP 5)</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {stats.topArticles.map((article, i) => (
                <div key={article.id} className="flex items-start gap-3 text-sm">
                  <span className="bg-primary/10 text-primary flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-xs font-bold">
                    {i + 1}
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-medium">{article.title}</p>
                    <p className="text-muted-foreground text-xs">
                      {article.source_name} &middot; {article.view_count?.toLocaleString() ?? 0}회
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
