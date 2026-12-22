import { getSitemapUrl } from '@/utils/url';

/**
 * 검색 색인·검색 유입에 기여하지 않고, 모델 학습·데이터 수집 목적으로만 새 기사 URL을 훑는 AI 크롤러.
 * Googlebot·bingbot·Yeti(네이버)·Daum 등 검색엔진 크롤러는 아래 `User-agent: *` 규칙대로 그대로 허용한다.
 * (Google-Extended·Applebot-Extended는 각각 Gemini/Apple Intelligence 학습용으로, Google 검색·Applebot과 무관하다.)
 */
const AI_TRAINING_CRAWLERS = [
  'GPTBot',
  'ClaudeBot',
  'CCBot',
  'Google-Extended',
  'Applebot-Extended',
  'Bytespider',
  'meta-externalagent',
  'Amazonbot',
  'cohere-ai',
];

export async function GET() {
  const sitemapUrl = getSitemapUrl();

  const aiCrawlerRules = AI_TRAINING_CRAWLERS.map((bot) => `User-agent: ${bot}\nDisallow: /`).join('\n\n');

  const robotsTxt = `# Allow all crawlers
User-agent: *
Allow: /
Disallow: /api/
Disallow: /admin
Disallow: /mypage
Disallow: /profile
Disallow: /account
Disallow: /auth/
Disallow: /error
Disallow: /newsletter/

# AI 학습용 크롤러는 새 기사 URL을 훑지 않게 막는다(검색 색인과 무관)
${aiCrawlerRules}

# Sitemap location
Sitemap: ${sitemapUrl}`;

  return new Response(robotsTxt, {
    status: 200,
    headers: {
      'Content-Type': 'text/plain',
      'Cache-Control': 'public, max-age=3600, s-maxage=3600',
    },
  });
}
