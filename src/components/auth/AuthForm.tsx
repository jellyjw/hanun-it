'use client';

import { useState, useTransition } from 'react';
import { useForm } from 'react-hook-form';
import { useRouter } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { DotsLoader } from '@/components/ui/DotsLoader';
import { TextField as Field, RevealButton } from '@/components/ui/TextField';
import SocialLogin from '@/components/auth/SocialLogin';
import { loginWithCredentials, signupWithCredentials } from '@/app/auth/login/actions';
import { useToast } from '@/hooks/use-toast';

interface LoginFormData {
  email: string;
  password: string;
}

interface SignupFormData {
  email: string;
  password: string;
  confirmPassword: string;
}

// 비밀번호 강도 계산 함수
const calculatePasswordStrength = (password: string) => {
  let score = 0;
  if (password.length >= 6) score += 1;
  if (password.length >= 8) score += 1;
  if (/[a-z]/.test(password)) score += 1;
  if (/[A-Z]/.test(password)) score += 1;
  if (/\d/.test(password)) score += 1;
  if (/[^A-Za-z0-9]/.test(password)) score += 1;
  return score;
};

const getPasswordStrengthLabel = (score: number) => {
  if (score <= 2) return { level: 1, label: '조금 약해요', bar: 'bg-red-500', text: 'text-red-600' };
  if (score <= 4) return { level: 2, label: '괜찮아요', bar: 'bg-amber-400', text: 'text-amber-600' };
  return { level: 3, label: '안전해요', bar: 'bg-brand-500', text: 'text-brand-700' };
};

export default function AuthForm() {
  const [isLogin, setIsLogin] = useState(true);
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();
  const router = useRouter();
  const { toast } = useToast();

  const loginForm = useForm<LoginFormData>({
    defaultValues: {
      email: '',
      password: '',
    },
    mode: 'onChange',
  });

  const signupForm = useForm<SignupFormData>({
    defaultValues: {
      email: '',
      password: '',
      confirmPassword: '',
    },
    mode: 'onChange',
  });

  const onLoginSubmit = (data: LoginFormData) => {
    setError(null);

    startTransition(async () => {
      try {
        const result = await loginWithCredentials(data);
        if (result.success) {
          toast({
            title: '로그인했어요',
            variant: 'success',
          });
          router.push('/articles');
        } else {
          setError(result.error || '이메일이나 비밀번호를 다시 확인해 주세요.');
        }
      } catch {
        setError('로그인하지 못했어요. 잠시 후 다시 시도해 주세요.');
      }
    });
  };

  const onSignupSubmit = (data: SignupFormData) => {
    setError(null);
    startTransition(async () => {
      try {
        const result = await signupWithCredentials(data);
        if (result.success) {
          setError(null);
          toast({
            title: '가입 확인 메일을 보냈어요',
            description: '메일함에서 인증 링크를 눌러 주세요.',
            variant: 'success',
          });
          setIsLogin(true);
          signupForm.reset();
        } else {
          setError(result.error || '가입하지 못했어요. 입력한 내용을 확인해 주세요.');
        }
      } catch {
        setError('가입하지 못했어요. 잠시 후 다시 시도해 주세요.');
      }
    });
  };

  const toggleMode = () => {
    setIsLogin(!isLogin);
    setError(null);
    loginForm.reset();
    signupForm.reset();
    setShowPassword(false);
    setShowConfirmPassword(false);
  };

  // 이메일 유효성 검사
  const emailValidation = {
    required: '이메일을 입력해 주세요',
    pattern: {
      value: /^[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}$/i,
      message: '이메일 형식이 아니에요',
    },
  };

  // 비밀번호 유효성 검사
  const passwordValidation = {
    required: '비밀번호를 입력해 주세요',
    minLength: {
      value: 6,
      message: '6자 이상 입력해 주세요',
    },
    validate: {
      hasLowerCase: (value: string) => /[a-z]/.test(value) || '영문 소문자를 넣어 주세요',
      hasUpperCase: (value: string) => /[A-Z]/.test(value) || '영문 대문자를 넣어 주세요',
      hasNumber: (value: string) => /\d/.test(value) || '숫자를 넣어 주세요',
    },
  };

  // 현재 비밀번호 강도 계산 (회원가입 시에만)
  const currentPassword = signupForm.watch('password');
  const passwordStrength = !isLogin && currentPassword ? calculatePasswordStrength(currentPassword) : 0;
  const strengthInfo = getPasswordStrengthLabel(passwordStrength);

  const loginErrors = loginForm.formState.errors;
  const signupErrors = signupForm.formState.errors;

  return (
    <div className="w-full">
      <h1 className="text-[26px] font-bold leading-[1.35] tracking-[-0.02em] text-gray-900">
        {isLogin ? (
          '다시 만나서 반가워요'
        ) : (
          <>
            한눈IT 계정을
            <br />
            만들어 볼까요?
          </>
        )}
      </h1>
      <p className="mt-2 text-[15px] leading-relaxed text-gray-500">
        {isLogin
          ? '로그인하면 좋아요한 글과 읽은 글을 모아 볼 수 있어요.'
          : '가입하면 주간 뉴스레터와 좋아요 기록을 쓸 수 있어요.'}
      </p>

      <div className="mt-8">
        <SocialLogin />
      </div>

      <div className="my-7 flex items-center gap-3 text-[13px] text-gray-400">
        <span className="h-px flex-1 bg-gray-200" />
        이메일로 {isLogin ? '로그인' : '가입'}
        <span className="h-px flex-1 bg-gray-200" />
      </div>

      {error && (
        <div role="alert" className="mb-5 rounded-xl bg-red-50 px-4 py-3 text-[14px] leading-relaxed text-red-700">
          {error}
        </div>
      )}

      {isLogin ? (
        <form onSubmit={loginForm.handleSubmit(onLoginSubmit)} className="space-y-5" noValidate>
          <Field
            id="email"
            type="email"
            label="이메일"
            autoComplete="email"
            placeholder="name@example.com"
            error={loginErrors.email?.message}
            {...loginForm.register('email', emailValidation)}
          />
          <Field
            id="password"
            type={showPassword ? 'text' : 'password'}
            label="비밀번호"
            autoComplete="current-password"
            placeholder="비밀번호"
            error={loginErrors.password?.message}
            trailing={<RevealButton shown={showPassword} onToggle={() => setShowPassword(!showPassword)} />}
            {...loginForm.register('password', { required: '비밀번호를 입력해 주세요' })}
          />
          <Button type="submit" size="lg" className="mt-2 w-full" disabled={isPending || !loginForm.formState.isValid}>
            {isPending ? <DotsLoader label="로그인하는 중" tone="light" /> : '로그인'}
          </Button>
        </form>
      ) : (
        <form onSubmit={signupForm.handleSubmit(onSignupSubmit)} className="space-y-5" noValidate>
          <Field
            id="signup-email"
            type="email"
            label="이메일"
            autoComplete="email"
            placeholder="name@example.com"
            error={signupErrors.email?.message}
            {...signupForm.register('email', emailValidation)}
          />
          <div className="space-y-2.5">
            <Field
              id="signup-password"
              type={showPassword ? 'text' : 'password'}
              label="비밀번호"
              autoComplete="new-password"
              placeholder="영문 대소문자와 숫자를 섞어 6자 이상"
              error={signupErrors.password?.message}
              trailing={<RevealButton shown={showPassword} onToggle={() => setShowPassword(!showPassword)} />}
              {...signupForm.register('password', passwordValidation)}
            />
            {currentPassword && (
              <div className="flex items-center gap-3" aria-live="polite">
                <div className="flex flex-1 gap-1">
                  {[1, 2, 3].map((step) => (
                    <span
                      key={step}
                      className={`h-1 flex-1 rounded-full transition-colors ${
                        step <= strengthInfo.level ? strengthInfo.bar : 'bg-gray-200'
                      }`}
                    />
                  ))}
                </div>
                <span className={`text-[12px] font-semibold ${strengthInfo.text}`}>{strengthInfo.label}</span>
              </div>
            )}
          </div>
          <Field
            id="confirmPassword"
            type={showConfirmPassword ? 'text' : 'password'}
            label="비밀번호 확인"
            autoComplete="new-password"
            placeholder="한 번 더 입력해 주세요"
            error={signupErrors.confirmPassword?.message}
            trailing={
              <RevealButton shown={showConfirmPassword} onToggle={() => setShowConfirmPassword(!showConfirmPassword)} />
            }
            {...signupForm.register('confirmPassword', {
              required: '비밀번호를 한 번 더 입력해 주세요',
              validate: (value) => value === signupForm.watch('password') || '비밀번호가 서로 달라요',
            })}
          />
          <Button type="submit" size="lg" className="mt-2 w-full" disabled={isPending || !signupForm.formState.isValid}>
            {isPending ? <DotsLoader label="가입하는 중" tone="light" /> : '가입하기'}
          </Button>
        </form>
      )}

      <p className="mt-8 text-center text-[14px] text-gray-500">
        {isLogin ? '아직 계정이 없나요?' : '이미 계정이 있나요?'}
        <button
          type="button"
          onClick={toggleMode}
          disabled={isPending}
          className="ml-1.5 font-semibold text-gray-900 underline-offset-4 hover:underline disabled:opacity-40"
        >
          {isLogin ? '회원가입' : '로그인'}
        </button>
      </p>
    </div>
  );
}
