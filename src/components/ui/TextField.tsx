'use client';

import { forwardRef, type InputHTMLAttributes, type ReactNode } from 'react';
import { Eye, EyeOff } from 'lucide-react';

/** 회색 면 위에 얹힌 입력칸. 포커스하면 흰 바탕에 초록 테두리로 바뀐다. */
export interface TextFieldProps extends InputHTMLAttributes<HTMLInputElement> {
  label: string;
  error?: string;
  trailing?: ReactNode;
}

export const TextField = forwardRef<HTMLInputElement, TextFieldProps>(
  ({ label, error, trailing, id, ...props }, ref) => (
    <div className="space-y-2">
      <label htmlFor={id} className="block text-[13px] font-semibold text-gray-600">
        {label}
      </label>
      <div className="relative">
        <input
          id={id}
          ref={ref}
          aria-invalid={!!error}
          aria-describedby={error ? `${id}-error` : undefined}
          className={`h-[52px] w-full rounded-xl border bg-gray-50 px-4 text-[16px] text-gray-900 outline-none transition-colors placeholder:text-gray-400 focus:bg-white ${
            trailing ? 'pr-12' : ''
          } ${
            error
              ? 'border-red-400 bg-white focus:border-red-500'
              : 'border-transparent focus:border-brand-500 focus:ring-4 focus:ring-brand-500/10'
          }`}
          {...props}
        />
        {trailing && <div className="absolute inset-y-0 right-2 flex items-center">{trailing}</div>}
      </div>
      {error && (
        <p id={`${id}-error`} className="text-[13px] text-red-600">
          {error}
        </p>
      )}
    </div>
  ),
);
TextField.displayName = 'TextField';

export function RevealButton({ shown, onToggle }: { shown: boolean; onToggle: () => void }) {
  return (
    <button
      type="button"
      onClick={onToggle}
      aria-label={shown ? '비밀번호 숨기기' : '비밀번호 보기'}
      className="flex h-9 w-9 items-center justify-center rounded-lg text-gray-400 transition-colors hover:bg-gray-100 hover:text-gray-600"
    >
      {shown ? <EyeOff className="h-[18px] w-[18px]" /> : <Eye className="h-[18px] w-[18px]" />}
    </button>
  );
}
