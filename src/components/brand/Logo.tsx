interface LogoProps {
  /** 마크 한 변의 크기(px) */
  size?: number;
  /** 마크 옆에 '한눈IT' 글자를 함께 그린다 */
  withWordmark?: boolean;
  className?: string;
}

/** 한눈IT 마크: 초록 라운드 사각형 안의 눈. 흩어진 IT 소식을 한눈에 본다는 뜻이다. */
export function LogoMark({ size = 28 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 32 32" aria-hidden="true" className="shrink-0">
      <rect width="32" height="32" rx="9" fill="#10B981" />
      <path
        d="M5.5 16c2.9-4.6 6.4-6.9 10.5-6.9s7.6 2.3 10.5 6.9c-2.9 4.6-6.4 6.9-10.5 6.9S8.4 20.6 5.5 16Z"
        fill="#FFFFFF"
      />
      <circle cx="16" cy="16" r="3.6" fill="#191F28" />
      <circle cx="17.4" cy="14.6" r="1.1" fill="#FFFFFF" />
    </svg>
  );
}

export function Logo({ size = 28, withWordmark = true, className = '' }: LogoProps) {
  return (
    <span className={`inline-flex items-center gap-2 ${className}`}>
      <LogoMark size={size} />
      {withWordmark && (
        <span className="text-[19px] font-extrabold tracking-[-0.03em] text-gray-900 sm:text-xl">한눈IT</span>
      )}
    </span>
  );
}
