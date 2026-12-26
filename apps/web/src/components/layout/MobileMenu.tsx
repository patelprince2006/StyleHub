'use client';

import { AnimatePresence, motion } from 'framer-motion';
import { LayoutDashboard, LogOut, Scissors, X } from 'lucide-react';
import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { ThemeToggle } from '@/components/ui/theme-toggle';
import { cn, getDashboardPathForRole } from '@/lib/utils';
import { AuthUser } from '@stylehub/shared';

export interface NavItemLink {
  href: string;
  label: string;
}

interface MobileMenuProps {
  open: boolean;
  onClose: () => void;
  links: NavItemLink[];
  pathname: string;
  user: AuthUser | null;
  onLogout: () => Promise<void>;
}

export function MobileMenu({
  open,
  onClose,
  links,
  pathname,
  user,
  onLogout,
}: MobileMenuProps) {
  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.18 }}
          className="fixed inset-0 z-50 lg:hidden"
        >
          <div
            onClick={onClose}
            className="fixed inset-0 bg-black/60 backdrop-blur-sm"
          />

          <motion.nav
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={{ type: 'spring', stiffness: 340, damping: 34 }}
            aria-label="Mobile Navigation"
            id="mobile-navigation"
            className="fixed inset-y-0 right-0 z-10 flex w-[min(22rem,92vw)] flex-col justify-between gap-5 overflow-y-auto overscroll-contain border-l border-line bg-canvas p-5 pb-[max(1.25rem,env(safe-area-inset-bottom))] shadow-2xl"
          >
            <div>
              <div className="mb-8 flex items-center justify-between">
                <Link
                  href="/"
                  onClick={onClose}
                  className="flex items-center gap-2.5"
                >
                  <div className="flex h-9 w-9 items-center justify-center rounded-xl border border-champagne/40 bg-elevated text-champagne">
                    <Scissors className="h-4 w-4" />
                  </div>
                  <span className="font-heading text-lg font-semibold text-ink">
                    StyleHub
                  </span>
                </Link>
                <div className="flex items-center gap-2">
                  <ThemeToggle />
                  <button
                    type="button"
                    onClick={onClose}
                    aria-label="Close mobile menu"
                    className="grid h-11 w-11 place-items-center rounded-xl text-ink-muted hover:bg-elevated hover:text-ink"
                  >
                    <X className="h-5 w-5" />
                  </button>
                </div>
              </div>

              <div className="space-y-1.5">
                {links.map((link) => {
                  const isActive =
                    link.href === '/'
                      ? pathname === '/'
                      : pathname === link.href;
                  return (
                    <Link
                      key={link.href}
                      href={link.href}
                      onClick={onClose}
                      className={cn(
                        'flex items-center justify-between rounded-xl px-4 py-3 text-sm font-medium transition-colors',
                        isActive
                          ? 'border border-champagne/30 bg-champagne/15 text-accent-ink'
                          : 'text-ink-muted hover:bg-elevated hover:text-ink',
                      )}
                    >
                      <span>{link.label}</span>
                      {isActive && (
                        <span className="h-1.5 w-1.5 rounded-full bg-champagne" />
                      )}
                    </Link>
                  );
                })}
              </div>
            </div>

            <div className="space-y-3 border-t border-line pt-5">
              {user ? (
                <>
                  <Link
                    href={getDashboardPathForRole(user.role)}
                    onClick={onClose}
                    className="block"
                  >
                    <Button className="w-full">
                      <LayoutDashboard className="h-4 w-4" />
                      Open Dashboard
                    </Button>
                  </Link>
                  <Button
                    type="button"
                    variant="outline"
                    className="w-full"
                    onClick={() => {
                      onClose();
                      void onLogout();
                    }}
                  >
                    <LogOut className="h-4 w-4" />
                    Sign Out
                  </Button>
                </>
              ) : (
                <>
                  <Link href="/login" onClick={onClose} className="block">
                    <Button variant="outline" className="w-full">
                      Login
                    </Button>
                  </Link>
                  <Link href="/register" onClick={onClose} className="block">
                    <Button className="w-full">Get Started</Button>
                  </Link>
                </>
              )}
            </div>
          </motion.nav>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
