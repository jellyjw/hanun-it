import type { Metadata } from 'next';
import Link from 'next/link';
import { InfoPageShell, InfoSection } from '@/components/legal/InfoPageShell';

export const metadata: Metadata = {
  title: '한눈IT 소개',
  description:
    '한눈IT는 국내 IT 기업 기술 블로그와 해외 개발 아티클을 모아 AI 요약과 함께 제공하는 개발자용 큐레이션 서비스입니다.',
  alternates: { canonical: 'https://hanun-it.com/about' },
};

export default function AboutPage() {
  return (
    <InfoPageShell title="한눈IT 소개" subtitle="국내외 IT 기술 아티클을 한눈에, 핵심만 빠르게">
      <InfoSection title="한눈IT는 어떤 서비스인가요?">
        <p>
          한눈IT는 개발자와 IT 실무자가 매일 쏟아지는 기술 글을 하나하나 찾아다니지 않아도 되도록 만든 큐레이션
          서비스입니다. 토스, 카카오, 네이버 D2, 우아한형제들, 당근마켓, 라인, 쿠팡 같은 국내 IT 기업의 기술 블로그와
          GitHub Blog, Netflix Tech Blog, AWS Blog 같은 해외 엔지니어링 블로그의 새 글을 한곳에서 볼 수 있습니다.
        </p>
      </InfoSection>

      <InfoSection title="한눈IT가 더하는 것">
        <ul className="list-inside list-disc space-y-2 pl-2">
          <li>
            <strong>AI 핵심 요약</strong>: 국내 기술 블로그 글마다 본문을 읽고 핵심 내용을 3~5문장으로 정리한 요약을
            붙입니다. 긴 글을 열기 전에 내게 필요한 글인지 바로 판단할 수 있습니다.
          </li>
          <li>
            <strong>한눈 해설</strong>: 요약과 함께 글의 핵심 키워드, 난이도(입문·중급·고급), 어떤 개발자에게 특히
            도움이 되는지를 정리해 읽을 글을 고르기 쉽게 합니다.
          </li>
          <li>
            <strong>이번 주 한눈 픽</strong>: 한눈IT 에디터가 매주 꼭 읽어볼 글을 직접 골라, 왜 읽을 만한지 추천 이유를
            적어 소개합니다.{' '}
            <Link href="/picks" className="text-blue-600 underline">
              한눈 픽 보러 가기
            </Link>
          </li>
          <li>
            <strong>분야별 분류와 검색</strong>: 프론트엔드, 백엔드, AI·데이터, 개인 블로그 등으로 나누고 제목·출처로
            검색할 수 있습니다.
          </li>
          <li>
            <strong>인기순 정렬</strong>: 한눈IT 이용자들이 많이 읽은 글을 모아 볼 수 있습니다.
          </li>
          <li>
            <strong>좋아요·댓글·뉴스레터</strong>: 관심 있는 글을 저장하고, 의견을 나누고, 주간 뉴스레터로 받아볼 수
            있습니다.
          </li>
        </ul>
      </InfoSection>

      <InfoSection title="콘텐츠 운영 원칙">
        <ul className="list-inside list-disc space-y-2 pl-2">
          <li>원문의 저작권은 각 글의 작성자와 운영 기업에 있습니다. 한눈IT는 글 전체를 옮겨 싣지 않습니다.</li>
          <li>
            각 글 페이지에는 요약과 본문 앞부분만 보여 주고, 반드시 원문 링크를 함께 제공해 원문 사이트로 연결합니다.
          </li>
          <li>AI 요약은 이해를 돕기 위한 참고 자료이며, 정확한 내용은 원문을 기준으로 합니다.</li>
          <li>
            원문 작성자가 게시 중단을 요청하시면 확인 후 바로 내립니다. 요청은{' '}
            <Link href="/contact" className="text-purple-600 underline underline-offset-4">
              문의하기
            </Link>
            로 보내 주세요.
          </li>
        </ul>
      </InfoSection>

      <InfoSection title="운영자">
        <p>
          한눈IT는 개인 개발자가 직접 기획·개발·운영하는 서비스입니다. 서비스 운영 비용은 사이트에 게재되는 광고
          수익으로 충당합니다. 서비스에 대한 제안이나 오류 제보는 언제든 환영합니다.
        </p>
        <div className="mt-3 rounded-lg bg-gray-50 p-4">
          <p className="font-medium text-gray-900">한눈IT 운영팀</p>
          <p className="mt-1 text-sm text-gray-600">이메일: hanun.help@gmail.com</p>
        </div>
      </InfoSection>
    </InfoPageShell>
  );
}
