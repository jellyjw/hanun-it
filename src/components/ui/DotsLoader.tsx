/** 세 점이 차례로 깜빡이는 작은 로더. 스켈레톤이나 배너 대신 '지금 바뀌는 중'만 조용히 알린다. */
export function DotsLoader({
  label = '불러오는 중',
  tone = 'brand',
  className = '',
}: {
  label?: string;
  /** brand: 흰 바탕 위 초록 점, light: 초록 버튼 위 흰 점 */
  tone?: 'brand' | 'light';
  className?: string;
}) {
  return (
    <span role="status" className={`inline-flex items-center gap-1 ${className}`}>
      <span className="sr-only">{label}</span>
      {[0, 1, 2].map((i) => (
        <span
          key={i}
          aria-hidden="true"
          className={`h-1.5 w-1.5 animate-pulse rounded-full motion-reduce:animate-none ${
            tone === 'light' ? 'bg-white' : 'bg-brand-500'
          }`}
          style={{ animationDelay: `${i * 160}ms`, animationDuration: '960ms' }}
        />
      ))}
    </span>
  );
}
