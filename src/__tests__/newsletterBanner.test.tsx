import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ArticleGrid } from '@/app/articles/components/ArticleGrid';
import { NewsletterBanner } from '@/components/newsletter/NewsletterBanner';
import type { ArticleCardData } from '@/types/articles';

const auth = vi.hoisted(() => ({ value: { user: null as { id: string } | null, loading: false } }));
vi.mock('@/hooks/useAuth', () => ({ useAuth: () => auth.value }));

const wrap = (ui: React.ReactNode) =>
  render(<QueryClientProvider client={new QueryClient()}>{ui}</QueryClientProvider>);

let serverSubscribed = false;
let postResult: { success: boolean; error?: string } = { success: true };

beforeEach(() => {
  auth.value = { user: null, loading: false };
  serverSubscribed = false;
  postResult = { success: true };
  vi.stubGlobal(
    'fetch',
    vi.fn(async (_url: string, init?: RequestInit) => ({
      json: async () =>
        init?.method === 'POST' ? postResult : { success: true, data: { isSubscribed: serverSubscribed } },
    })),
  );
});
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

describe('NewsletterBanner', () => {
  it('비로그인 방문자는 로그인 화면으로 보내고 구독 상태 API는 부르지 않는다', () => {
    wrap(<NewsletterBanner placement="list" />);
    expect(screen.getByRole('link', { name: '로그인하고 구독하기' })).toHaveAttribute('href', '/auth/login');
    expect(fetch).not.toHaveBeenCalled();
  });

  it('이미 구독한 사람에게는 보이지 않는다', async () => {
    auth.value = { user: { id: 'u1' }, loading: false };
    serverSubscribed = true;
    wrap(<NewsletterBanner placement="list" />);
    await waitFor(() => expect(screen.queryByRole('complementary')).toBeNull());
  });

  it('구독하면 완료 문구로 바뀐다', async () => {
    auth.value = { user: { id: 'u1' }, loading: false };
    wrap(<NewsletterBanner placement="article" />);
    const button = screen.getByRole('button', { name: '구독하기' });
    await waitFor(() => expect(button).toBeEnabled());
    fireEvent.click(button);
    expect(await screen.findByText(/구독했어요\. 월요일 아침에 만나요/)).toBeInTheDocument();
  });

  it('구독에 실패하면 버튼을 그대로 둔다', async () => {
    auth.value = { user: { id: 'u1' }, loading: false };
    postResult = { success: false, error: '실패' };
    wrap(<NewsletterBanner placement="article" />);
    const button = screen.getByRole('button', { name: '구독하기' });
    await waitFor(() => expect(button).toBeEnabled());
    fireEvent.click(button);
    await waitFor(() => expect(fetch).toHaveBeenCalledTimes(2));
    await waitFor(() => expect(screen.getByRole('button', { name: '구독하기' })).toBeEnabled());
  });
});

describe('ArticleGrid 배너 위치', () => {
  const articles = Array.from({ length: 9 }, (_, i) => ({
    id: String(i),
    title: `글 ${i}`,
    description: '',
    thumbnail: '',
    source_name: '토스',
    pub_date: '2026-12-01',
    category: 'domestic',
  })) as unknown as ArticleCardData[];
  const grid = (count: number, show = true) =>
    wrap(
      <ArticleGrid
        articles={articles.slice(0, count)}
        selectedCategory="domestic"
        searchValue=""
        failedImages={new Set()}
        onImageError={() => {}}
        showNewsletterBanner={show}
      />,
    );

  it('여섯 번째 카드 뒤에 들어간다', () => {
    grid(9);
    const banner = screen.getByRole('complementary');
    expect(Array.from(banner.parentElement!.children).indexOf(banner)).toBe(6);
  });

  it('글이 6개 이하거나 꺼져 있으면 넣지 않는다', () => {
    grid(6);
    grid(9, false);
    expect(screen.queryByRole('complementary')).toBeNull();
  });
});
