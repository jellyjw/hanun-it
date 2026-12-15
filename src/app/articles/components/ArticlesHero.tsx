/** 목록 페이지 상단 소개. 순수 표현용 컴포넌트. */
export function ArticlesHero() {
  return (
    <div className="mb-8 sm:mb-10">
      <h1 className="text-[28px] font-bold leading-tight tracking-tight text-gray-900 sm:text-[40px]">
        오늘의 IT 소식,
        <br className="sm:hidden" /> 한눈에 모아봤어요
      </h1>
      <p className="mt-3 text-[15px] leading-relaxed text-gray-600 sm:text-[17px]">
        국내외 기술 블로그와 IT 뉴스, 인기 영상을 매일 모아서 보여드려요.
      </p>
    </div>
  );
}
