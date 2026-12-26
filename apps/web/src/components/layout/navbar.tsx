'use client';

import { motion } from 'framer-motion';
import { LayoutDashboard, LogOut, Menu, Scissors } from 'lucide-react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useState } from 'react';
import { MobileMenu, NavItemLink } from '@/components/layout/MobileMenu';
import { NotificationBell } from '@/components/layout/NotificationBell';
import { Button } from '@/components/ui/button';
import { ThemeToggle } from '@/components/ui/theme-toggle';
import { cn, getDashboardPathForRole } from '@/lib/utils';
import { useAuth } from '@/providers/auth-provider';

const NAV_LINKS: NavItemLink[] = [
  { href: '/', label: 'Home' },
  { href: '/salons', label: 'Explore Salons' },
  { href: '/ai-studio', label: 'AI Style Studio' },
  { href: '/book', label: 'Book Appointment' },
  { href: '/about', label: 'About' },
  { href: '/contact', label: 'Contact' },
];

export function Navbar() {
  const pathname = usePathname();
  const { user, isLoading, logout } = useAuth();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    let rafId = 0;
    const update = () => {
      rafId = 0;
      const next = window.scrollY > 20;
      setScrolled((prev) => (prev === next ? prev : next));
    };
    const onScroll = () => {
      if (!rafId) rafId = window.requestAnimationFrame(update);
    };
    update();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => {
      window.removeEventListener('scroll', onScroll);
      if (rafId) window.cancelAnimationFrame(rafId);
    };
  }, []);

  return (
    <>
      <header
        className={cn(
          'fixed inset-x-0 top-0 z-40 px-4 py-3 transform-gpu transition-transform duration-200 ease-out sm:px-6',
          scrolled ? '-translate-y-0.5' : 'translate-y-0',
        )}
      >
        <div
          className={cn(
            'nav-panel mx-auto flex h-14 max-w-7xl items-center justify-between rounded-2xl px-4 transition-[background-color,border-color,box-shadow] duration-200 sm:px-5',
            scrolled
              ? 'border border-line bg-surface/95 shadow-md backdrop-blur-md'
              : 'border border-line/60 bg-surface/85 backdrop-blur-sm',
          )}
        >
          {/* Logo */}
          <Link href="/" className="nav-brand group flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl border border-champagne/40 bg-elevated text-champagne transition-transform duration-200 group-hover:scale-105">
              <Scissors className="h-4 w-4" />
            </div>
            <div className="flex flex-col leading-none">
              <span className="font-heading text-lg font-bold tracking-tight text-ink">
                StyleHub
              </span>
              <span className="hidden text-[9px] uppercase tracking-[0.22em] text-champagne min-[400px]:inline">
                Salon Marketplace
              </span>
            </div>
          </Link>

          {/* Desktop Navigation */}
          <nav className="hidden items-center gap-1 lg:flex">
            {NAV_LINKS.map((link) => {
              const isActive =
                link.href === '/'
                  ? pathname === '/'
                  : pathname.startsWith(link.href);
              return (
                <Link
                  key={link.href}
                  href={link.href}
                  className={cn(
                    'relative whitespace-nowrap rounded-xl px-2 py-2 text-[13px] font-medium transition-colors xl:px-3.5',
                    isActive
                      ? 'text-accent-ink'
                      : 'text-ink-muted hover:text-ink',
                  )}
                >
                  {isActive && (
                    <motion.span
                      layoutId="navbar-active-pill"
                      transition={{ type: 'spring', stiffness: 380, damping: 32 }}
                      className="nav-active absolute inset-0 -z-10 rounded-xl border border-champagne/30 bg-champagne/10"
                    />
                  )}
                  {link.label}
                </Link>
              );
            })}
          </nav>

          {/* Right Auth / Theme / Notifications / Dashboard Actions */}
          <div className="nav-actions hidden items-center gap-2 lg:flex">
            <ThemeToggle />
            {!isLoading && user && <NotificationBell />}
            {!isLoading && user ? (
              <>
                <Link href={getDashboardPathForRole(user.role)}>
                  <Button size="sm" variant="secondary" className="rounded-xl">
                    <LayoutDashboard className="h-3.5 w-3.5 text-champagne" />
                    Dashboard
                  </Button>
                </Link>
                <Button
                  type="button"
                  size="sm"
                  variant="ghost"
                  onClick={() => void logout()}
                  className="rounded-xl"
                >
                  <LogOut className="h-3.5 w-3.5" />
                  Sign Out
                </Button>
              </>
            ) : (
              <>
                <Link href="/login">
                  <Button size="sm" variant="ghost" className="rounded-xl">
                    Login
                  </Button>
                </Link>
                <Link href="/register" className="nav-register">
                  <Button size="sm" className="rounded-xl px-4">
                    Get Started
                  </Button>
                </Link>
              </>
            )}
          </div>

          {/* Mobile Actions */}
          <div className="flex shrink-0 items-center gap-1 sm:gap-2 lg:hidden">
            <ThemeToggle className="h-11 w-11" />
            {!isLoading && user && <NotificationBell />}
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              aria-label="Open navigation menu"
              aria-expanded={mobileOpen}
              aria-controls="mobile-navigation"
              className="grid h-11 w-11 place-items-center rounded-xl border border-line bg-surface/90 text-ink hover:border-champagne/50"
            >
              <Menu className="h-5 w-5" />
            </button>
          </div>
        </div>
      </header>

      <MobileMenu
        open={mobileOpen}
        onClose={() => setMobileOpen(false)}
        links={NAV_LINKS}
        pathname={pathname}
        user={user}
        onLogout={logout}
      />
    </>
  );
}
