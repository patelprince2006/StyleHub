'use client';

import { ReactNode } from 'react';
import { cn } from '@/lib/utils';

interface MagneticButtonProps {
  children: ReactNode;
  className?: string;
  strength?: number;
}

export function MagneticButton({ children, className }: MagneticButtonProps) {
  return (
    <div
      className={cn(
        'inline-block transition-transform duration-150 ease-out hover:-translate-y-0.5',
        className,
      )}
    >
      {children}
    </div>
  );
}
