interface FallbackThumbnailProps {
  title: string;
  category?: string;
  sourceName: string;
  isDomestic: boolean;
  className?: string;
}

// 썸네일이 없는 글에 붙이는 표지. 그라디언트 없이 옅은 단색 바탕 + 진한 같은 색 글자로 그린다.
// 같은 출처는 항상 같은 색이 나오도록 출처 이름으로 색을 고른다.
const TONES = [
  { bg: '#E8F3FF', fg: '#1B64DA' }, // blue
  { bg: '#E6F7EF', fg: '#0E7C52' }, // green
  { bg: '#FFF1E6', fg: '#B5530C' }, // orange
  { bg: '#F3EDFC', fg: '#6B3FB0' }, // purple
  { bg: '#E5F6F7', fg: '#0B7480' }, // teal
  { bg: '#F2F4F6', fg: '#333D4B' }, // grey
] as const;

function pickTone(seed: string) {
  let hash = 0;
  for (let i = 0; i < seed.length; i++) hash = (hash * 31 + seed.charCodeAt(i)) >>> 0;
  return TONES[hash % TONES.length];
}

const TECH_KEYWORDS = [
  'react native',
  'react',
  'vue',
  'angular',
  'svelte',
  'next.js',
  'nuxt',
  'typescript',
  'javascript',
  'python',
  'kotlin',
  'swift',
  'flutter',
  'java',
  'node.js',
  'spring',
  'django',
  'fastapi',
  'docker',
  'kubernetes',
  'aws',
  'gcp',
  'firebase',
  'mongodb',
  'postgresql',
  'mysql',
  'redis',
  'graphql',
  'llm',
  'chatgpt',
  'figma',
  'design system',
];

// 제목에서 대표 키워드를 뽑는다. 없으면 제목 앞부분을 쓴다.
function extractKeyword(title: string) {
  const lowerTitle = title.toLowerCase();
  for (const keyword of TECH_KEYWORDS) {
    if (lowerTitle.includes(keyword)) return keyword.toUpperCase();
  }
  const words = title.split(' ').filter(Boolean);
  return words.slice(0, 3).join(' ');
}

export default function FallbackThumbnail({ title, sourceName, className = '' }: FallbackThumbnailProps) {
  const tone = pickTone(sourceName || title);
  const keyword = extractKeyword(title);

  return (
    <div
      className={`flex h-full w-full flex-col justify-between p-4 sm:p-5 ${className}`}
      style={{ backgroundColor: tone.bg, color: tone.fg }}
      aria-hidden="true"
    >
      <span className="line-clamp-1 text-xs font-semibold sm:text-[13px]">{sourceName}</span>
      <span className="line-clamp-2 text-lg font-bold leading-snug tracking-tight sm:text-xl">{keyword}</span>
    </div>
  );
}
