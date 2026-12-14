'use client';

import { useState } from 'react';
import { useAuth } from '@/hooks/useAuth';
import { useToast } from '@/hooks/use-toast';
import { createClient } from '@/utils/supabase/client';
import { DELETE_CONFIRM_PHRASE } from '@/lib/account-deletion';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { DotsLoader } from '@/components/ui/DotsLoader';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';

export default function DeleteAccountSection() {
  const { user, isAdmin } = useAuth();
  const { toast } = useToast();
  const [open, setOpen] = useState(false);
  const [confirmation, setConfirmation] = useState('');
  const [loading, setLoading] = useState(false);

  if (!user) return null;

  const expected = user.email || DELETE_CONFIRM_PHRASE;
  const matches = user.email
    ? confirmation.trim().toLowerCase() === user.email.toLowerCase()
    : confirmation.trim() === DELETE_CONFIRM_PHRASE;

  async function handleDelete() {
    if (!matches) return;
    try {
      setLoading(true);
      const response = await fetch('/api/users/me/account', {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ confirmation }),
      });
      const data = await response.json();

      if (!data.success) {
        toast({ title: data.error || '탈퇴하지 못했어요', variant: 'error' });
        return;
      }

      // 브라우저에 남은 세션도 정리한 뒤 홈으로 보낸다.
      await createClient()
        .auth.signOut({ scope: 'local' })
        .catch(() => undefined);
      toast({ title: '탈퇴했어요. 그동안 이용해 주셔서 고마워요', variant: 'success' });
      window.location.href = '/';
    } catch (error) {
      console.error('회원 탈퇴 오류:', error);
      toast({ title: '탈퇴하지 못했어요', variant: 'error' });
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="mt-16 text-center">
      {isAdmin ? (
        <p className="text-[13px] text-gray-400">관리자 계정은 여기서 탈퇴할 수 없어요.</p>
      ) : (
        <button
          type="button"
          className="text-[13px] text-gray-400 underline underline-offset-4 transition-colors hover:text-gray-600"
          onClick={() => {
            setConfirmation('');
            setOpen(true);
          }}
        >
          회원 탈퇴
        </button>
      )}

      <Dialog open={open} onOpenChange={(next) => !loading && setOpen(next)}>
        <DialogContent className="rounded-3xl p-7 text-left sm:max-w-[400px]">
          <DialogHeader className="text-left">
            <DialogTitle className="text-[20px] font-bold leading-snug">정말 탈퇴할까요?</DialogTitle>
            <DialogDescription className="pt-1 text-[15px] leading-relaxed text-gray-500">
              댓글, 좋아요, 읽은 기록, 뉴스레터 구독이 바로 지워지고 되돌릴 수 없어요.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-2">
            <label htmlFor="deleteConfirm" className="block text-[13px] text-gray-600">
              확인을 위해 <span className="font-semibold text-gray-900">{expected}</span>을(를) 입력해 주세요.
            </label>
            <Input
              id="deleteConfirm"
              value={confirmation}
              onChange={(e) => setConfirmation(e.target.value)}
              placeholder={expected}
              autoComplete="off"
              className="h-12 rounded-xl border-transparent bg-gray-50 px-4 text-[15px] focus-visible:border-red-400 focus-visible:bg-white focus-visible:ring-0 focus-visible:ring-offset-0"
            />
          </div>

          <DialogFooter className="mt-2 grid grid-cols-2 gap-2 sm:space-x-0">
            <Button variant="secondary" size="lg" onClick={() => setOpen(false)} disabled={loading}>
              취소
            </Button>
            <Button
              size="lg"
              className="bg-red-500 hover:bg-red-600 active:bg-red-700"
              onClick={handleDelete}
              disabled={!matches || loading}
            >
              {loading ? <DotsLoader label="탈퇴하는 중" tone="light" /> : '탈퇴하기'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
