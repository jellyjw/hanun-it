interface PeekingLetterProps {
  /** 구독을 마치면 편지가 봉투 안으로 들어간다 */
  tucked?: boolean;
  className?: string;
}

/** 봉투 밖으로 빼꼼 내다보는 편지. 편지에 한눈IT 마크의 눈이 그려져 있다. */
export function PeekingLetter({ tucked = false, className = '' }: PeekingLetterProps) {
  return (
    <svg viewBox="0 0 200 160" aria-hidden="true" className={className}>
      {/* 봉투 안쪽 */}
      <path d="M16 78 92 24a14 14 0 0 1 16 0l76 54v82H16Z" fill="#065F46" />

      {/* 편지 */}
      <g
        className={`transition-transform duration-500 ease-out motion-reduce:transition-none ${
          tucked ? 'translate-y-[58px]' : 'group-hover/banner:-translate-y-1.5'
        }`}
      >
        <rect x="36" y="8" width="128" height="140" rx="10" fill="#FFFFFF" />
        <path
          d="M58 52c11.6-18.4 25.6-27.6 42-27.600s30.4 9.2 42 27.600c-11.6 18.4-25.6 27.6-42 27.600S69.6 70.4 58 52Z"
          fill="#D1FAE5"
        />
        <circle cx="100" cy="52" r="17" fill="#191F28" />
        <circle cx="106.5" cy="45.5" r="5.5" fill="#FFFFFF" />
        <rect x="58" y="92" width="84" height="7" rx="3.5" fill="#E5E8EB" />
      </g>

      {/* 봉투 앞면 */}
      <path d="M16 78 100 128 184 78v82H16Z" fill="#10B981" />
      <path d="M16 160 88 121a25 25 0 0 1 24 0l72 39Z" fill="#34D399" />
    </svg>
  );
}
