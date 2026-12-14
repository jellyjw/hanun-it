import { createClient } from '@/utils/supabase/client';
import { Github } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';

interface SocialLoginProps {
  redirectTo?: string;
}

export default function SocialLogin({ redirectTo = '/articles' }: SocialLoginProps) {
  const supabase = createClient();
  const { toast } = useToast();

  const handleSocialLogin = async (provider: 'github' | 'google' | 'kakao') => {
    try {
      // 환경에 따른 리다이렉트 URL 설정
      const baseUrl = process.env.NEXT_PUBLIC_SITE_URL || window.location.origin;

      const { error } = await supabase.auth.signInWithOAuth({
        provider,
        options: {
          redirectTo: `${baseUrl}/auth/callback?redirect=${redirectTo}`,
        },
      });

      if (error) {
        console.error(`${provider} 로그인 오류:`, error);
        toast({
          title: '로그인하지 못했어요',
          description: '잠시 후 다시 시도해 주세요.',
          variant: 'error',
        });
      }
    } catch (error) {
      console.error(`${provider} 로그인 오류:`, error);
      toast({
        title: '로그인하지 못했어요',
        description: '잠시 후 다시 시도해 주세요.',
        variant: 'error',
      });
    }
  };

  const base =
    'flex h-[52px] w-full items-center justify-center gap-2.5 rounded-xl text-[15px] font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500 focus-visible:ring-offset-2';

  return (
    <div className="space-y-2.5">
      <button
        type="button"
        onClick={() => handleSocialLogin('github')}
        className={`${base} bg-gray-900 text-white hover:bg-gray-800 active:bg-gray-950`}
      >
        <Github className="h-5 w-5" aria-hidden />
        GitHub로 계속하기
      </button>
      <button
        type="button"
        onClick={() => handleSocialLogin('google')}
        className={`${base} border border-gray-200 bg-white text-gray-800 hover:bg-gray-50 active:bg-gray-100`}
      >
        <svg className="h-5 w-5" viewBox="0 0 24 24" aria-hidden>
          <path
            fill="#4285F4"
            d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
          />
          <path
            fill="#34A853"
            d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
          />
          <path
            fill="#FBBC05"
            d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
          />
          <path
            fill="#EA4335"
            d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
          />
        </svg>
        Google로 계속하기
      </button>
    </div>
  );
}
