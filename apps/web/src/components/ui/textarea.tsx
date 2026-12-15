import * as React from 'react';
import { cn } from '@/lib/utils';

export type TextareaProps = React.TextareaHTMLAttributes<HTMLTextAreaElement>;

export const Textarea = React.forwardRef<HTMLTextAreaElement, TextareaProps>(
  ({ className, ...props }, ref) => (
    <textarea
      className={cn(
        'flex min-h-[110px] w-full rounded-xl border border-white/10 bg-[#11131A] px-3.5 py-2.5 text-sm text-[#F8F7F4] placeholder:text-[#A5A5AC]/55 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C9A46A]/45 focus-visible:border-[#C9A46A]/70 disabled:cursor-not-allowed disabled:opacity-50',
        className,
      )}
      ref={ref}
      {...props}
    />
  ),
);
Textarea.displayName = 'Textarea';
