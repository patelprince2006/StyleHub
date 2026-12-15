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
    default: 'border-white/10 bg-[#171A23]',
    gold: 'border-[#C9A46A]/35 bg-gradient-to-br from-[#1B1813] to-[#171A23]',
    emerald: 'border-emerald-500/30 bg-gradient-to-br from-[#111D18] to-[#171A23]',
    amber: 'border-amber-500/30 bg-gradient-to-br from-[#1E1911] to-[#171A23]',
  };

  return (
    <div
      className={cn(
        'flex flex-col justify-between rounded-2xl border p-5 shadow-lg transition-colors hover:border-[#C9A46A]/45',
        toneStyles[tone],
        className,
      )}
    >
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-xs font-medium uppercase tracking-[0.14em] text-[#A5A5AC]">
            {label}
          </p>
          <div className="mt-2 font-heading text-2xl font-semibold text-[#F8F7F4] sm:text-3xl">
            {value}
          </div>
        </div>
        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-white/10 bg-[#11131A] text-[#C9A46A]">
          {icon}
        </div>
      </div>

      {sublabel && (
        <div className="mt-4 border-t border-white/10 pt-3 text-xs text-[#A5A5AC]">
          {sublabel}
        </div>
      )}
    </div>
  );
}
