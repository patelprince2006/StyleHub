'use client';

import { ReactNode } from 'react';
import { cn } from '@/lib/utils';

interface TiltCardProps {
  children: ReactNode;
  className?: string;
  maxTilt?: number;
  glare?: boolean;
}

export function TiltCard({ children, className }: TiltCardProps) {
  return (
    <div
      className={cn(
        'relative transition-transform duration-200 ease-out hover:-translate-y-1',
        className,
      )}
    >
      {children}
    </div>
  );
}
