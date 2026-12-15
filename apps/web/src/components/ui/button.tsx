import { cva, type VariantProps } from 'class-variance-authority';
import * as React from 'react';
import { cn } from '@/lib/utils';

const buttonVariants = cva(
  'inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-xl text-sm font-medium transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C9A46A]/60 focus-visible:ring-offset-2 focus-visible:ring-offset-[#08090D] disabled:pointer-events-none disabled:opacity-45 active:scale-[0.98]',
  {
    variants: {
      variant: {
        default:
          'bg-gradient-to-r from-[#E8D4B0] via-[#C9A46A] to-[#B58E52] text-[#08090D] font-semibold shadow-[0_8px_24px_rgba(201,164,106,0.28)] hover:brightness-105',
        bronze:
          'bg-[#C9A46A] text-[#08090D] font-semibold hover:bg-[#D6B884] shadow-[0_8px_24px_rgba(201,164,106,0.22)]',
        outline:
          'border border-white/15 bg-white/[0.03] text-[#F8F7F4] hover:border-[#C9A46A]/50 hover:bg-white/[0.08]',
        ghost:
          'text-[#A5A5AC] hover:bg-white/[0.06] hover:text-[#F8F7F4]',
        destructive:
          'bg-rose-500/15 border border-rose-500/35 text-rose-200 hover:bg-rose-500/25',
        secondary:
          'bg-[#171A23] border border-white/10 text-[#F8F7F4] hover:bg-[#1E222E]',
      },
      size: {
        default: 'h-11 px-5 py-2.5',
        sm: 'h-9 rounded-lg px-3.5 text-xs',
        lg: 'h-12 rounded-xl px-7 text-base',
        icon: 'h-10 w-10',
      },
    },
    defaultVariants: {
      variant: 'default',
      size: 'default',
    },
  },
);

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {}

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant, size, ...props }, ref) => (
    <button
      ref={ref}
      className={cn(buttonVariants({ variant, size, className }))}
      {...props}
    />
  ),
);
Button.displayName = 'Button';
