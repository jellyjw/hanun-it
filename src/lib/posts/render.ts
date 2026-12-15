import { Marked } from 'marked';
import hljs from 'highlight.js';
import sanitizeHtml from 'sanitize-html';

/**
 * 게시판 글 마크다운 → 안전한 HTML (서버 전용).
 * 기사 본문용 utils/markdown.ts는 RSS 본문을 살리려는 보정(ASCII 표 변환 등)이 많아서
 * 직접 쓰는 글에는 전역 설정을 건드리지 않는 별도 Marked 인스턴스를 쓴다.
 */

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
}

const postMarked = new Marked({
  gfm: true,
  // 에디터에서 줄을 바꾸면 화면에서도 줄이 바뀌도록(velog와 같은 동작)
  breaks: true,
  renderer: {
    code({ text, lang }) {
      const language = (lang ?? '').trim().split(/\s+/)[0];
      if (language && hljs.getLanguage(language)) {
        try {
          const highlighted = hljs.highlight(text, { language }).value;
          return `<pre><code class="hljs language-${language}">${highlighted}</code></pre>\n`;
        } catch {
          // 아래 기본 처리
        }
      }
      return `<pre><code class="hljs">${escapeHtml(text)}</code></pre>\n`;
    },
  },
});

const POST_HTML_OPTIONS: sanitizeHtml.IOptions = {
  allowedTags: [
    ...sanitizeHtml.defaults.allowedTags,
    'img',
    'figure',
    'figcaption',
    'del',
    'ins',
    'details',
    'summary',
  ],
  allowedAttributes: {
    a: ['href', 'name', 'target', 'rel', 'title'],
    img: ['src', 'alt', 'title', 'width', 'height', 'loading'],
    code: ['class'],
    span: ['class'],
    pre: ['class'],
    th: ['align', 'colspan', 'rowspan'],
    td: ['align', 'colspan', 'rowspan'],
    ol: ['start'],
  },
  allowedClasses: {
    code: ['hljs', /^language-[\w-]+$/],
    span: [/^hljs-[\w-]+$/],
    pre: ['hljs'],
  },
  allowedSchemes: ['http', 'https', 'mailto'],
  allowedSchemesByTag: { img: ['http', 'https'] },
  transformTags: {
    // 바깥 링크는 새 창으로
    a: (tagName, attribs) => {
      const href = attribs.href ?? '';
      if (/^https?:\/\//.test(href) && !/^https?:\/\/(www\.)?hanun-it\.com/.test(href)) {
        return { tagName, attribs: { ...attribs, target: '_blank', rel: 'noopener noreferrer' } };
      }
      return { tagName, attribs };
    },
    img: (tagName, attribs) => ({ tagName, attribs: { ...attribs, loading: 'lazy' } }),
  },
};

export function renderPostMarkdown(markdown: string): string {
  if (!markdown) return '';
  const html = postMarked.parse(markdown, { async: false }) as string;
  return sanitizeHtml(html, POST_HTML_OPTIONS);
}
