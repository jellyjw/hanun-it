import Link from 'next/link';
import { categoryLabel, formatPostDate, POST_CATEGORIES, type Post, type PostCategory } from '@/lib/posts';

const CATEGORY_STYLE: Record<PostCategory, string> = {
  notice: 'bg-brand-50 text-brand-700',
  note: 'bg-gray-100 text-gray-600',
  changelog: 'bg-emerald-50 text-emerald-700',
};

export function CategoryBadge({ category }: { category: PostCategory }) {
  return (
    <span
      className={`inline-block shrink-0 rounded-md px-2 py-0.5 text-xs font-semibold ${CATEGORY_STYLE[category] ?? CATEGORY_STYLE.note}`}
    >
      {categoryLabel(category)}
    </span>
  );
}

/**
 * 게시판 분류 탭. active가 없으면 '전체'.
 * 공개된 글이 있는 분류만 보여 준다(빈 분류 탭을 누르면 "아직 올라온 글이 없어요"만 나오는 빈 화면이 되므로).
 */
export function BoardTabs({ active, available }: { active?: PostCategory; available: PostCategory[] }) {
  const tabs = [
    { href: '/board', label: '전체', value: undefined },
    ...POST_CATEGORIES.filter((c) => available.includes(c.value) || c.value === active).map((c) => ({
      href: `/board/category/${c.value}`,
      label: c.label,
      value: c.value,
    })),
  ];
  return (
    <nav
      aria-label="게시판 분류"
      className="flex gap-x-1 overflow-x-auto border-b border-gray-100 [scrollbar-width:none]"
    >
      {tabs.map((tab) => {
        const selected = tab.value === active;
        return (
          <Link
            key={tab.href}
            href={tab.href}
            aria-current={selected ? 'page' : undefined}
            className={`-mb-px shrink-0 border-b-2 px-3 py-3 text-[15px] ${
              selected
                ? 'border-gray-900 font-semibold text-gray-900'
                : 'border-transparent text-gray-500 hover:text-gray-900'
            }`}
          >
            {tab.label}
          </Link>
        );
      })}
    </nav>
  );
}

/** 게시판 목록(서버 컴포넌트). pinned 글은 맨 위에 옅은 배경으로 고정한다. */
export function BoardList({ posts, pinned = [] }: { posts: Post[]; pinned?: Post[] }) {
  if (posts.length === 0 && pinned.length === 0) {
    return <p className="py-16 text-center text-gray-500">아직 올라온 글이 없어요.</p>;
  }
  const row = (post: Post, isPinned: boolean) => (
    <li key={`${isPinned ? 'pin-' : ''}${post.id}`} className={isPinned ? 'bg-gray-50' : undefined}>
      <Link href={`/board/${post.slug}`} className="group flex items-center gap-3 px-2 py-4 sm:px-3">
        <CategoryBadge category={post.category} />
        <span className="min-w-0 flex-1 truncate text-[16px] text-gray-900 group-hover:text-brand-700">
          {isPinned ? <strong className="font-semibold">{post.title}</strong> : post.title}
        </span>
        <time dateTime={post.published_at ?? undefined} className="hidden shrink-0 text-sm text-gray-400 sm:block">
          {formatPostDate(post.published_at)}
        </time>
      </Link>
    </li>
  );
  return (
    <ul className="divide-y divide-gray-100 border-b border-gray-100">
      {pinned.map((post) => row(post, true))}
      {posts.map((post) => row(post, false))}
    </ul>
  );
}
