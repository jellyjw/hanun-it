'use client';

import { useState } from 'react';
import { useAuth } from '@/hooks/useAuth';
import { useToast } from '@/hooks/use-toast';
import { Button } from '@/components/ui/button';
import { DotsLoader } from '@/components/ui/DotsLoader';
import { TextField, RevealButton } from '@/components/ui/TextField';

export default function PasswordChangeForm() {
  const { isSocialLogin } = useAuth();
  const { toast } = useToast();

  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [open, setOpen] = useState(false);

  const getPasswordStrength = (password: string) => {
    if (!password) return { level: 0, text: '', color: '' };

    let score = 0;
    if (password.length >= 8) score++;
    if (/[A-Z]/.test(password)) score++;
    if (/[a-z]/.test(password)) score++;
    if (/[0-9]/.test(password)) score++;
    if (/[^A-Za-z0-9]/.test(password)) score++;

    if (score <= 2) return { level: 1, text: '조금 약해요', color: 'bg-red-500' };
    if (score <= 3) return { level: 2, text: '괜찮아요', color: 'bg-amber-400' };
    return { level: 3, text: '안전해요', color: 'bg-brand-500' };
  };

  const passwordStrength = getPasswordStrength(newPassword);

  async function handleChangePassword() {
    if (!newPassword || !confirmPassword) {
      toast({ title: '새 비밀번호를 입력해 주세요', variant: 'error' });
      return;
    }

    if (newPassword !== confirmPassword) {
      toast({ title: '새 비밀번호가 서로 달라요', variant: 'error' });
      return;
    }

    if (newPassword.length < 8) {
      toast({ title: '비밀번호는 8자 이상이어야 해요', variant: 'error' });
      return;
    }

    try {
      setLoading(true);

      const response = await fetch('/api/users/me/password', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ newPassword, confirmPassword }),
      });

      const data = await response.json();

      if (!data.success) {
        toast({ title: data.error || '비밀번호를 바꾸지 못했어요', variant: 'error' });
        return;
      }

      toast({ title: '비밀번호를 바꿨어요', variant: 'success' });
      setNewPassword('');
      setConfirmPassword('');
      setOpen(false);
    } catch (error) {
      console.error('비밀번호 변경 오류:', error);
      toast({ title: '비밀번호를 바꾸지 못했어요', variant: 'error' });
    } finally {
      setLoading(false);
    }
  }

  if (isSocialLogin) {
    return (
      <div className="py-5">
        <p className="text-[16px] font-semibold text-gray-900">비밀번호</p>
        <p className="mt-0.5 text-[14px] text-gray-500">소셜 계정으로 로그인해서 비밀번호가 따로 없어요.</p>
      </div>
    );
  }

  const mismatch = !!confirmPassword && newPassword !== confirmPassword;

  return (
    <div className="py-5">
      <div className="flex items-center gap-4">
        <div className="min-w-0 flex-1">
          <p className="text-[16px] font-semibold text-gray-900">비밀번호</p>
          <p className="mt-0.5 text-[14px] text-gray-500">8자 이상, 대소문자와 숫자를 섞어 주세요.</p>
        </div>
        <Button
          variant="secondary"
          size="sm"
          className="shrink-0 px-3.5"
          aria-expanded={open}
          aria-controls="password-form"
          onClick={() => setOpen(!open)}
        >
          {open ? '닫기' : '변경'}
        </Button>
      </div>

      {open && (
        <form
          id="password-form"
          className="mt-5 space-y-4"
          onSubmit={(e) => {
            e.preventDefault();
            handleChangePassword();
          }}
        >
          <div className="space-y-2.5">
            <TextField
              id="newPassword"
              label="새 비밀번호"
              type={showNewPassword ? 'text' : 'password'}
              autoComplete="new-password"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              placeholder="8자 이상"
              trailing={<RevealButton shown={showNewPassword} onToggle={() => setShowNewPassword(!showNewPassword)} />}
            />
            {newPassword && (
              <div className="flex items-center gap-3" aria-live="polite">
                <div className="flex flex-1 gap-1">
                  {[1, 2, 3].map((level) => (
                    <span
                      key={level}
                      className={`h-1 flex-1 rounded-full transition-colors ${
                        level <= passwordStrength.level ? passwordStrength.color : 'bg-gray-200'
                      }`}
                    />
                  ))}
                </div>
                <span className="text-[12px] font-semibold text-gray-500">{passwordStrength.text}</span>
              </div>
            )}
          </div>
          <TextField
            id="confirmPassword"
            label="새 비밀번호 확인"
            type={showConfirmPassword ? 'text' : 'password'}
            autoComplete="new-password"
            value={confirmPassword}
            onChange={(e) => setConfirmPassword(e.target.value)}
            placeholder="한 번 더 입력해 주세요"
            error={mismatch ? '비밀번호가 서로 달라요' : undefined}
            trailing={
              <RevealButton shown={showConfirmPassword} onToggle={() => setShowConfirmPassword(!showConfirmPassword)} />
            }
          />
          <Button
            type="submit"
            size="lg"
            className="w-full"
            disabled={loading || !newPassword || !confirmPassword || mismatch}
          >
            {loading ? <DotsLoader label="바꾸는 중" tone="light" /> : '비밀번호 바꾸기'}
          </Button>
        </form>
      )}
    </div>
  );
}
