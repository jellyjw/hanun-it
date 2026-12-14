'use client';

import { useState } from 'react';
import { Button } from '@/components/ui/button';

export function TestSendButton() {
  const [sending, setSending] = useState(false);
  const [result, setResult] = useState<string | null>(null);

  const handleClick = async () => {
    setSending(true);
    setResult(null);
    try {
      const res = await fetch('/api/newsletter/send', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ testOnly: true }),
      });
      const json = await res.json();
      if (!res.ok || !json.success) {
        setResult(`실패: ${json.error ?? res.status}`);
      } else if (json.failedCount > 0) {
        setResult(`실패: ${(json.errors ?? []).join(', ') || '알 수 없는 오류'}`);
      } else if (json.sentCount === 0) {
        setResult('보낼 이메일 주소를 찾지 못했어요.');
      } else {
        setResult('내 메일로 테스트 뉴스레터를 보냈어요. 메일함을 확인해 주세요.');
      }
    } catch {
      setResult('실패: 요청 중 오류가 발생했어요.');
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="flex flex-col items-start gap-2 sm:items-end">
      <Button onClick={handleClick} disabled={sending} variant="outline" size="sm">
        {sending ? '보내는 중...' : '나에게 테스트 발송'}
      </Button>
      {result && <p className="text-muted-foreground text-xs">{result}</p>}
    </div>
  );
}
