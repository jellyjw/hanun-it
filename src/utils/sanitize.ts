import sanitizeHtml from 'sanitize-html';
import { processArticleContent } from '@/utils/markdown';

/**
 * 기사 본문 HTML 새니타이즈 설정.
 *
 * 기존에는 isomorphic-dompurify(내부적으로 jsdom)로 서버 렌더 시점에 새니타이즈했지만,
 * jsdom이 로드 시 __dirname 기준으로 default-stylesheet.css를 읽어 서버 번들/런타임에서
 * ENOENT·ERR_REQUIRE_ESM 오류로 /articles/[slug] 가 500이 났다. jsdom 없이 Node·브라우저
 * 어디서나 동작하는 sanitize-html로 교체한다.
 */
const ARTICLE_HTML_OPTIONS: sanitizeHtml.IOptions = {
  allowedTags: [
    ...sanitizeHtml.defaults.allowedTags,
    'img',
    'picture',
    'source',
    'figure',
    'figcaption',
    'video',
    'audio',
    'track',
    'details',
    'summary',
    'del',
    'ins',
  ],
  allowedAttributes: {
    ...sanitizeHtml.defaults.allowedAttributes,
    '*': ['class', 'id', 'style', 'dir', 'lang', 'title', 'role'],
    a: ['href', 'name', 'target', 'rel'],
    img: ['src', 'srcset', 'sizes', 'alt', 'title', 'width', 'height', 'loading'],
    source: ['src', 'srcset', 'sizes', 'type', 'media'],
    video: ['src', 'poster', 'width', 'height', 'controls', 'preload', 'playsinline', 'loop', 'muted'],
    audio: ['src', 'controls', 'preload', 'loop'],
    td: ['colspan', 'rowspan', 'headers'],
    th: ['colspan', 'rowspan', 'scope', 'headers'],
    time: ['datetime'],
  },
  allowedSchemes: ['http', 'https', 'mailto', 'tel'],
  allowedSchemesByTag: {
    img: ['http', 'https', 'data'],
    source: ['http', 'https'],
    video: ['http', 'https'],
    audio: ['http', 'https'],
  },
  allowProtocolRelative: true,
};

/**
 * 저장된 기사 본문을 화면에 렌더링해도 안전한 HTML로 변환한다.
 * - 마크다운/일반 텍스트는 HTML로 변환한 뒤 새니타이즈한다.
 * - 서버(페이지·API)에서만 호출하고, 클라이언트로는 정제된 HTML만 전달한다.
 */
export function toSafeArticleHtml(rawContent: string): string {
  if (!rawContent) return '';

  const html = processArticleContent(rawContent);
  return sanitizeHtml(html, ARTICLE_HTML_OPTIONS);
}
