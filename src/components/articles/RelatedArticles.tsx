import Link from 'next/link';
import type { RelatedArticle } from '@/lib/relatedArticles';

const formatDate = (value: string) =>
  new Date(value).toLocaleDateString('ko-KR', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
    timeZone: 'Asia/Seoul',
  });

/** 기사 하단의 다른 글 목록. 서버에서 그려 첫 HTML에 링크가 들어간다. */
export default function RelatedArticles({ articles }: { articles: RelatedArticle[] }) {
  if (articles.length === 0) return null;

  return (
    <section className="mb-12" aria-labelledby="related-articles-title">
      <h2 id="related-articles-title" className="mb-2 text-[20px] font-bold tracking-tight text-gray-900">
        함께 읽으면 좋은 글
      </h2>
      <ul className="divide-y divide-gray-100">
        {articles.map((article) => (
          <li key={article.id}>
            {/* 화면에 보이기만 해도 기사 5개를 미리 불러와 서버를 쓰지 않도록 prefetch를 끈다. */}
            <Link
              href={`/articles/${article.id}`}
              prefetch={false}
              className="group block rounded-lg py-3.5 outline-none focus-visible:ring-2 focus-visible:ring-brand-500"
            >
              <span className="block break-keep text-[16px] font-semibold leading-[1.5] text-gray-900 group-hover:text-brand-600">
                {article.title}
              </span>
              <span className="mt-1 block text-[13px] text-gray-500">
                {article.source_name} · {formatDate(article.pub_date)}
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
