import { ReactNode } from 'react';
import { cn } from '@/lib/utils';

interface StatsCardProps {
  label: string;
  value: ReactNode;
  sublabel?: ReactNode;
  icon: ReactNode;
  tone?: 'default' | 'gold' | 'emerald' | 'amber';
  className?: string;
}

export function StatsCard({
  label,
  value,
  sublabel,
  icon,
  tone = 'default',
  className,
}: StatsCardProps) {
  const toneStyles = {
    default: 'border-line bg-elevated',
    gold: 'border-champagne/35 bg-gradient-to-br from-champagne/10 to-surface dark:from-[#1B1813] dark:to-[#171A23]',
    emerald:
      'border-emerald-500/30 bg-gradient-to-br from-emerald-500/10 to-surface dark:from-[#111D18] dark:to-[#171A23]',
    amber:
      'border-amber-500/30 bg-gradient-to-br from-amber-500/10 to-surface dark:from-[#1E1911] dark:to-[#171A23]',
  };

  return (
    <div
      className={cn(
        'flex flex-col justify-between rounded-2xl border p-5 shadow-sm transition-colors hover:border-champagne/45',
        toneStyles[tone],
        className,
      )}
    >
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-xs font-medium uppercase tracking-[0.14em] text-ink-muted">
            {label}
          </p>
          <div className="mt-2 font-heading text-2xl font-semibold text-ink sm:text-3xl">
            {value}
          </div>
        </div>
        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-line bg-surface text-champagne">
          {icon}
        </div>
      </div>

      {sublabel && (
        <div className="mt-4 border-t border-line pt-3 text-xs text-ink-muted">
          {sublabel}
        </div>
      )}
    </div>
  );
}
