'use client';

import { Moon, Sun } from 'lucide-react';
import { cn } from '@/lib/utils';
import { useTheme } from '@/providers/theme-provider';

interface ThemeToggleProps {
  className?: string;
  showLabel?: boolean;
}

export function ThemeToggle({ className, showLabel = false }: ThemeToggleProps) {
  const { theme, toggleTheme, mounted } = useTheme();
  const isDark = mounted ? theme === 'dark' : false;

  return (
    <button
      type="button"
      onClick={toggleTheme}
      aria-label={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
      title={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
      className={cn(
        'inline-flex h-9 items-center justify-center gap-2 rounded-xl border border-line bg-surface px-2.5 text-xs font-medium text-ink transition-colors hover:border-champagne/60 hover:bg-elevated',
        className,
      )}
    >
      {isDark ? (
        <>
          <Sun className="h-4 w-4 text-champagne" />
          {showLabel && <span>Light</span>}
        </>
      ) : (
        <>
          <Moon className="h-4 w-4 text-accent-ink" />
          {showLabel && <span>Dark</span>}
        </>
      )}
    </button>
  );
}
