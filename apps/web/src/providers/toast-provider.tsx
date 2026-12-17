'use client';

import { AnimatePresence, motion } from 'framer-motion';
import { AlertCircle, CheckCircle2, Info, X } from 'lucide-react';
import {
  createContext,
  ReactNode,
  useCallback,
  useContext,
  useState,
} from 'react';
import { cn } from '@/lib/utils';

type ToastVariant = 'success' | 'error' | 'info';

interface ToastItem {
  id: string;
  title?: string;
  message: string;
  variant: ToastVariant;
}

interface ToastContextValue {
  toast: (opts: { title?: string; message: string; variant?: ToastVariant }) => void;
}

const ToastContext = createContext<ToastContextValue | undefined>(undefined);

export function ToastProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<ToastItem[]>([]);

  const dismiss = useCallback((id: string) => {
    setItems((prev) => prev.filter((item) => item.id !== id));
  }, []);

  const toast = useCallback(
    ({
      title,
      message,
      variant = 'info',
    }: {
      title?: string;
      message: string;
      variant?: ToastVariant;
    }) => {
      const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
      setItems((prev) => [...prev.slice(-3), { id, title, message, variant }]);
      setTimeout(() => dismiss(id), 4500);
    },
    [dismiss],
  );

  return (
    <ToastContext.Provider value={{ toast }}>
      {children}
      <div
        aria-live="polite"
        className="pointer-events-none fixed bottom-5 right-5 z-[100] flex w-[calc(100%-2.5rem)] max-w-sm flex-col gap-2.5"
      >
        <AnimatePresence>
          {items.map((item) => {
            const Icon =
              item.variant === 'success'
                ? CheckCircle2
                : item.variant === 'error'
                  ? AlertCircle
                  : Info;

            return (
              <motion.div
                key={item.id}
                initial={{ opacity: 0, y: 12, scale: 0.97 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: 10, scale: 0.97 }}
                transition={{ duration: 0.18 }}
                className={cn(
                  'pointer-events-auto flex items-start gap-3 rounded-2xl border p-4 shadow-xl',
                  item.variant === 'success' &&
                    'border-emerald-500/35 bg-surface text-emerald-900 dark:bg-[#111716] dark:text-emerald-100',
                  item.variant === 'error' &&
                    'border-rose-500/35 bg-surface text-rose-900 dark:bg-[#1A1114] dark:text-rose-100',
                  item.variant === 'info' &&
                    'border-champagne/35 bg-surface text-ink',
                )}
              >
                <Icon
                  className={cn(
                    'mt-0.5 h-4 w-4 shrink-0',
                    item.variant === 'success' && 'text-emerald-500 dark:text-emerald-400',
                    item.variant === 'error' && 'text-rose-500 dark:text-rose-400',
                    item.variant === 'info' && 'text-champagne',
                  )}
                />
                <div className="min-w-0 flex-1">
                  {item.title && (
                    <p className="text-xs font-semibold uppercase tracking-wider text-accent-ink">
                      {item.title}
                    </p>
                  )}
                  <p className="text-sm leading-snug text-ink/90">{item.message}</p>
                </div>
                <button
                  type="button"
                  onClick={() => dismiss(item.id)}
                  className="rounded-lg p-1 text-ink-muted transition-colors hover:bg-elevated hover:text-ink"
                  aria-label="Dismiss notification"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </motion.div>
            );
          })}
        </AnimatePresence>
      </div>
    </ToastContext.Provider>
  );
}

export function useToast() {
  const ctx = useContext(ToastContext);
  if (!ctx) {
    throw new Error('useToast must be used within ToastProvider');
  }
  return ctx;
}
