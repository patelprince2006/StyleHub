import { AlertCircle, CheckCircle2, Info } from 'lucide-react';
import { cn } from '@/lib/utils';

interface FeedbackBannerProps {
  type: 'success' | 'error' | 'info';
  message: string;
  className?: string;
}

export function FeedbackBanner({ type, message, className }: FeedbackBannerProps) {
  const styles = {
    success:
      'bg-emerald-500/10 border-emerald-500/30 text-emerald-800 dark:text-emerald-200',
    error:
      'bg-rose-500/10 border-rose-500/30 text-rose-800 dark:text-rose-200',
    info: 'bg-champagne/10 border-champagne/35 text-accent-ink',
  };

  const Icon =
    type === 'success' ? CheckCircle2 : type === 'error' ? AlertCircle : Info;

  return (
    <div
      role="alert"
      className={cn(
        'flex items-start gap-2.5 rounded-xl border px-4 py-3 text-sm',
        styles[type],
        className,
      )}
    >
      <Icon className="mt-0.5 h-4 w-4 shrink-0" />
      <span>{message}</span>
    </div>
  );
}
