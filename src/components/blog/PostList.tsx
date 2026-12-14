import Link from 'next/link';
import { formatPostDate, postExcerpt, readingMinutes, type Post } from '@/lib/posts';

/** 블로그 글 목록(서버 컴포넌트) */
export function PostList({ posts }: { posts: Post[] }) {
  return (
    <ul className="divide-y divide-gray-100">
      {posts.map((post) => (
        <li key={post.id}>
          <Link href={`/blog/${post.slug}`} className="group flex gap-5 py-7">
            <div className="min-w-0 flex-1">
              {post.series && <p className="text-sm font-semibold text-blue-500">{post.series}</p>}
              <h2 className="mt-1 text-xl font-bold leading-snug text-gray-900 group-hover:text-blue-500">
                {post.title}
              </h2>
              <p className="mt-2 line-clamp-2 leading-relaxed text-gray-600">{postExcerpt(post)}</p>
              <p className="mt-3 text-sm text-gray-400">
                {formatPostDate(post.published_at)} · {readingMinutes(post.content)}분 읽기
                {post.tags.length > 0 && ` · ${post.tags.map((t) => `#${t}`).join(' ')}`}
              </p>
            </div>
            {post.cover_image && (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={post.cover_image}
                alt=""
                loading="lazy"
                className="hidden h-24 w-36 shrink-0 rounded-xl object-cover sm:block"
              />
            )}
          </Link>
        </li>
      ))}
    </ul>
  );
}
