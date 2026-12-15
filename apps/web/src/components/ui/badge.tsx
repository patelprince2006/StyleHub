import * as React from 'react';
import { cn } from '@/lib/utils';

export interface BadgeProps extends React.HTMLAttributes<HTMLSpanElement> {
  variant?: 'default' | 'bronze' | 'outline';
}

export function Badge({ className, variant = 'default', ...props }: BadgeProps) {
  const variants = {
    default: 'bg-white/[0.06] text-[#F8F7F4] border-white/15',
    bronze: 'bg-[#C9A46A]/15 text-[#E8D4B0] border-[#C9A46A]/35',
    outline: 'bg-transparent text-[#A5A5AC] border-white/15',
  };

  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-medium tracking-wide',
        variants[variant],
        className,
      )}
      {...props}
    />
  );
}
