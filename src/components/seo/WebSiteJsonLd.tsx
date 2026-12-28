/**
 * 구글 검색 결과에 표시할 사이트 이름을 알려준다.
 * 도메인 루트(/)는 /articles로 영구 리디렉션되므로 첫 화면인 /articles에 넣는다.
 */
export default function WebSiteJsonLd() {
  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'WebSite',
    name: '한눈IT',
    alternateName: ['hanun-it', 'hanun-it.com'],
    url: 'https://hanun-it.com/',
    publisher: {
      '@type': 'Organization',
      name: '한눈IT',
      url: 'https://hanun-it.com/',
      logo: 'https://hanun-it.com/assets/logo/logo.png',
    },
  };

  return <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />;
}
