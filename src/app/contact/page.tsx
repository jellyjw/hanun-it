import type { Metadata } from 'next';
import { InfoPageShell, InfoSection } from '@/components/legal/InfoPageShell';

export const metadata: Metadata = {
  title: '문의하기',
  description: '한눈IT 서비스 문의, 오류 제보, 게시 중단 요청, 제휴 문의 안내입니다.',
  alternates: { canonical: 'https://hanun-it.com/contact' },
};

export default function ContactPage() {
  return (
    <InfoPageShell title="문의하기" subtitle="보통 영업일 기준 2~3일 안에 답변드립니다">
      <InfoSection title="이메일">
        <div className="rounded-lg bg-gray-50 p-4">
          <p className="font-medium text-gray-900">hanun.help@gmail.com</p>
          <p className="mt-1 text-sm text-gray-600">
            <a href="mailto:hanun.help@gmail.com" className="text-purple-600 underline underline-offset-4">
              메일 보내기
            </a>
          </p>
        </div>
      </InfoSection>

      <InfoSection title="이런 내용을 보내 주세요">
        <ul className="list-inside list-disc space-y-2 pl-2">
          <li>
            <strong>게시 중단 요청</strong>: 원문 작성자 또는 운영 기업이시라면 해당 글의 한눈IT 주소와 원문 주소를 함께
            보내 주세요. 확인 후 바로 내립니다.
          </li>
          <li>
            <strong>기술 블로그 추가 요청</strong>: 수집했으면 하는 기술 블로그의 RSS 주소를 알려 주세요.
          </li>
          <li>
            <strong>오류 제보</strong>: 요약이 잘못되었거나 페이지가 깨지는 경우 화면 주소와 상황을 알려 주세요.
          </li>
          <li>
            <strong>개인정보 관련 문의</strong>: 회원 정보 조회·삭제, 뉴스레터 수신 거부 등은{' '}
            <a href="/privacy" className="text-purple-600 underline underline-offset-4">
              개인정보처리방침
            </a>
            을 참고해 주세요.
          </li>
          <li>
            <strong>제휴·광고 문의</strong>
          </li>
        </ul>
      </InfoSection>
    </InfoPageShell>
  );
}
