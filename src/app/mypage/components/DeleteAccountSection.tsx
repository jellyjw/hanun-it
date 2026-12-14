'use client';

import { useState } from 'react';
import { useAuth } from '@/hooks/useAuth';
import { useToast } from '@/hooks/use-toast';
import { createClient } from '@/utils/supabase/client';
import { DELETE_CONFIRM_PHRASE } from '@/lib/account-deletion';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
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
        toast({ title: data.error || '탈퇴 처리에 실패했습니다.', variant: 'error' });
        return;
      }

      // 브라우저에 남은 세션도 정리한 뒤 홈으로 보낸다.
      await createClient()
        .auth.signOut({ scope: 'local' })
        .catch(() => undefined);
      toast({ title: '탈퇴가 완료되었습니다. 그동안 이용해주셔서 감사합니다.', variant: 'success' });
      window.location.href = '/';
    } catch (error) {
      console.error('회원 탈퇴 오류:', error);
      toast({ title: '탈퇴 처리 중 오류가 발생했습니다.', variant: 'error' });
    } finally {
      setLoading(false);
    }
  }

  return (
    <Card>
      <CardContent className="p-6">
        <h3 className="text-sm font-semibold">회원 탈퇴</h3>
        <p className="text-muted-foreground mt-1.5 text-sm">
          탈퇴하면 계정과 작성한 댓글, 좋아요, 읽은 기록, 뉴스레터 구독이 모두 삭제되며 되돌릴 수 없습니다.
        </p>
        {isAdmin ? (
          <p className="text-muted-foreground mt-3 text-xs">관리자 계정은 마이페이지에서 탈퇴할 수 없습니다.</p>
        ) : (
          <Button
            variant="outline"
            size="sm"
            className="mt-4 border-red-200 text-red-600 hover:bg-red-50 hover:text-red-700 dark:border-red-900 dark:hover:bg-red-950"
            onClick={() => {
              setConfirmation('');
              setOpen(true);
            }}
          >
            회원 탈퇴
          </Button>
        )}

        <Dialog open={open} onOpenChange={(next) => !loading && setOpen(next)}>
          <DialogContent className="sm:max-w-md">
            <DialogHeader>
              <DialogTitle>정말 탈퇴하시겠어요?</DialogTitle>
              <DialogDescription>
                계정과 함께 작성한 댓글, 좋아요, 최근 본 글, 뉴스레터 구독 정보가 즉시 삭제됩니다. 삭제된 정보는 복구할
                수 없습니다.
              </DialogDescription>
            </DialogHeader>

            <div className="space-y-1.5">
              <Label htmlFor="deleteConfirm" className="text-muted-foreground text-xs">
                확인을 위해 <span className="font-semibold text-foreground">{expected}</span> 를 입력해주세요.
              </Label>
              <Input
                id="deleteConfirm"
                value={confirmation}
                onChange={(e) => setConfirmation(e.target.value)}
                placeholder={expected}
                autoComplete="off"
                className="text-sm"
              />
            </div>

            <DialogFooter className="gap-2 sm:gap-0">
              <Button variant="outline" size="sm" onClick={() => setOpen(false)} disabled={loading}>
                취소
              </Button>
              <Button variant="destructive" size="sm" onClick={handleDelete} disabled={!matches || loading}>
                {loading ? '탈퇴 처리 중...' : '탈퇴하기'}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </CardContent>
    </Card>
  );
}
