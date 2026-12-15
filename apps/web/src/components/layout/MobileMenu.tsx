'use client';

import { AnimatePresence, motion } from 'framer-motion';
import { LayoutDashboard, LogOut, Scissors, X } from 'lucide-react';
import Link from 'next/link';
import { Button } from '@/components/ui/button';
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
          transition={{ duration: 0.22 }}
          className="fixed inset-0 z-50 lg:hidden"
        >
          <div
            onClick={onClose}
            className="fixed inset-0 bg-black/75 backdrop-blur-md"
          />

          <motion.nav
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={{ type: 'spring', stiffness: 320, damping: 32 }}
            aria-label="Mobile Navigation"
            className="fixed inset-y-0 right-0 z-10 flex w-[82vw] max-w-sm flex-col justify-between border-l border-white/10 bg-[#08090D] p-6 shadow-2xl"
          >
            <div>
              <div className="mb-8 flex items-center justify-between">
                <Link
                  href="/"
                  onClick={onClose}
                  className="flex items-center gap-2.5"
                >
                  <div className="flex h-9 w-9 items-center justify-center rounded-xl border border-[#C9A46A]/40 bg-[#171A23] text-[#C9A46A]">
                    <Scissors className="h-4 w-4" />
                  </div>
                  <span className="font-heading text-lg font-semibold text-[#F8F7F4]">
                    StyleHub
                  </span>
                </Link>
                <button
                  type="button"
                  onClick={onClose}
                  aria-label="Close mobile menu"
                  className="rounded-xl p-2 text-[#A5A5AC] hover:bg-white/10 hover:text-white"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>

              <div className="space-y-1.5">
                {links.map((link, idx) => {
                  const isActive =
                    link.href === '/'
                      ? pathname === '/'
                      : pathname === link.href;
                  return (
                    <motion.div
                      key={link.href}
                      initial={{ opacity: 0, x: 16 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ delay: idx * 0.04 }}
                    >
                      <Link
                        href={link.href}
                        onClick={onClose}
                        className={cn(
                          'flex items-center justify-between rounded-xl px-4 py-3 text-sm font-medium transition-colors',
                          isActive
                            ? 'bg-[#C9A46A]/15 text-[#E8D4B0] border border-[#C9A46A]/30'
                            : 'text-[#A5A5AC] hover:bg-white/[0.05] hover:text-[#F8F7F4]',
                        )}
                      >
                        <span>{link.label}</span>
                        {isActive && (
                          <span className="h-1.5 w-1.5 rounded-full bg-[#C9A46A]" />
                        )}
                      </Link>
                    </motion.div>
                  );
                })}
              </div>
            </div>

            <div className="space-y-3 border-t border-white/10 pt-5">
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
