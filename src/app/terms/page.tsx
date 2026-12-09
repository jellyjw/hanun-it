import type { Metadata } from 'next';
import { InfoPageShell, InfoSection } from '@/components/legal/InfoPageShell';

export const metadata: Metadata = {
  title: '이용약관',
  description: '한눈IT 서비스 이용약관입니다.',
  alternates: { canonical: 'https://hanun-it.com/terms' },
};

export default function TermsPage() {
  return (
    <InfoPageShell title="이용약관" subtitle="시행일: 2026년 12월 10일">
      <InfoSection title="제1조 (목적)">
        <p>
          이 약관은 한눈IT(이하 &apos;서비스&apos;)가 제공하는 IT 아티클 큐레이션 서비스의 이용 조건과 절차, 이용자와
          서비스의 권리·의무 및 책임 사항을 정합니다.
        </p>
      </InfoSection>

      <InfoSection title="제2조 (서비스 내용)">
        <ul className="list-inside list-disc space-y-1 pl-2">
          <li>국내외 IT 기술 블로그·뉴스 글의 제목, 요약, 본문 일부와 원문 링크 제공</li>
          <li>AI를 이용한 글 요약 제공</li>
          <li>검색, 분류, 정렬, 좋아요, 댓글, 뉴스레터 등 부가 기능</li>
        </ul>
      </InfoSection>

      <InfoSection title="제3조 (저작권)">
        <p>
          서비스에 소개되는 원문의 저작권은 각 원저작자에게 있습니다. 서비스는 원문의 일부와 요약만 보여 주며, 전체
          내용은 원문 링크로 안내합니다. 원저작자의 게시 중단 요청이 있으면 지체 없이 해당 글을 내립니다. 서비스가 직접
          작성한 요약, 화면 구성, 소프트웨어의 권리는 서비스에 있습니다.
        </p>
      </InfoSection>

      <InfoSection title="제4조 (AI 요약에 대한 안내)">
        <p>
          AI 요약은 자동으로 생성되어 원문과 다르거나 부정확할 수 있습니다. 중요한 판단은 반드시 원문을 확인한 뒤에 해
          주세요. 서비스는 AI 요약의 정확성을 보증하지 않습니다.
        </p>
      </InfoSection>

      <InfoSection title="제5조 (이용자의 의무)">
        <ul className="list-inside list-disc space-y-1 pl-2">
          <li>타인의 권리를 침해하거나 법령에 어긋나는 댓글을 작성해서는 안 됩니다.</li>
          <li>자동화된 수단으로 서비스에 과도한 부하를 주어서는 안 됩니다.</li>
          <li>광고를 부정하게 클릭하거나 클릭을 유도해서는 안 됩니다.</li>
        </ul>
        <p className="mt-2">위반한 댓글은 예고 없이 삭제될 수 있고, 반복되면 이용이 제한될 수 있습니다.</p>
      </InfoSection>

      <InfoSection title="제6조 (광고)">
        <p>
          서비스는 운영 비용을 위해 Google AdSense 등 제3자 광고를 게재할 수 있습니다. 광고와 쿠키 사용에 관한 내용은
          개인정보처리방침에서 안내합니다.
        </p>
      </InfoSection>

      <InfoSection title="제7조 (면책)">
        <p>
          서비스는 원문 사이트의 내용, 가용성, 원문 링크로 이동한 뒤의 일에 대해 책임지지 않습니다. 천재지변, 외부
          서비스 장애 등 서비스가 통제할 수 없는 사유로 서비스를 제공하지 못한 경우에도 책임지지 않습니다.
        </p>
      </InfoSection>

      <InfoSection title="제8조 (약관의 변경)">
        <p>약관을 바꿀 때는 시행일 7일 전부터 이 페이지에 공지합니다.</p>
      </InfoSection>

      <InfoSection title="문의">
        <p>이 약관에 대한 문의는 hanun.help@gmail.com 으로 보내 주세요.</p>
      </InfoSection>
    </InfoPageShell>
  );
}
