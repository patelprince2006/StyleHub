import { cva, type VariantProps } from 'class-variance-authority';
import * as React from 'react';
import { cn } from '@/lib/utils';

const buttonVariants = cva(
  'inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-xl text-sm font-medium transition-[transform,background-color,color,border-color,box-shadow,opacity] duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-champagne/60 focus-visible:ring-offset-2 focus-visible:ring-offset-canvas disabled:pointer-events-none disabled:opacity-45 active:scale-[0.98]',
  {
    variants: {
      variant: {
        default:
          'bg-gradient-to-r from-[#E8D4B0] via-[#C9A46A] to-[#B58E52] text-[#08090D] font-semibold shadow-[0_8px_20px_rgba(201,164,106,0.25)] hover:brightness-105',
        bronze:
          'bg-champagne text-[#08090D] font-semibold hover:bg-[#D6B884] shadow-[0_6px_18px_rgba(201,164,106,0.22)]',
        outline:
          'border border-line-strong bg-surface/80 text-ink hover:border-champagne/60 hover:bg-elevated',
        ghost: 'text-ink-muted hover:bg-elevated hover:text-ink',
        destructive:
          'bg-rose-500/15 border border-rose-500/35 text-rose-700 dark:text-rose-200 hover:bg-rose-500/25',
        secondary:
          'bg-elevated border border-line text-ink hover:bg-subtle',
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
