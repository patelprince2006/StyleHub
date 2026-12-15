'use client';

import { motion } from 'framer-motion';
import { LayoutDashboard, LogOut, Menu, Scissors } from 'lucide-react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useState } from 'react';
import { MobileMenu, NavItemLink } from '@/components/layout/MobileMenu';
import { Button } from '@/components/ui/button';
import { cn, getDashboardPathForRole } from '@/lib/utils';
import { useAuth } from '@/providers/auth-provider';

const NAV_LINKS: NavItemLink[] = [
  { href: '/', label: 'Home' },
  { href: '/#discover-salons', label: 'Explore Salons' },
  { href: '/#ai-studio', label: 'AI Hairstyle Studio' },
  { href: '/#products', label: 'Products' },
  { href: '/about', label: 'About' },
];

export function Navbar() {
  const pathname = usePathname();
  const { user, isLoading, logout } = useAuth();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [activeAnchor, setActiveAnchor] = useState<string>('/');

  useEffect(() => {
    const onScroll = () => {
      setScrolled(window.scrollY > 24);
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    if (pathname !== '/') {
      setActiveAnchor(pathname);
    } else {
      setActiveAnchor('/');
    }
  }, [pathname]);

  return (
    <>
      <header
        className={cn(
          'fixed inset-x-0 top-0 z-40 transition-all duration-300',
          scrolled ? 'py-3 px-4 sm:px-6' : 'py-4 px-4 sm:px-6',
        )}
      >
        <div
          className={cn(
            'mx-auto flex h-14 max-w-7xl items-center justify-between rounded-2xl px-4 transition-all duration-300 sm:px-5',
            scrolled
              ? 'border border-white/10 bg-[#08090D]/80 shadow-[0_16px_40px_rgba(0,0,0,0.55)] backdrop-blur-xl'
              : 'border border-transparent bg-transparent',
          )}
        >
          {/* Logo */}
          <Link href="/" className="group flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl border border-[#C9A46A]/40 bg-[#11131A]/90 text-[#C9A46A] transition-transform duration-300 group-hover:scale-105">
              <Scissors className="h-4 w-4" />
            </div>
            <div className="flex flex-col leading-none">
              <span className="font-heading text-lg font-semibold tracking-tight text-[#F8F7F4]">
                StyleHub
              </span>
              <span className="text-[9px] uppercase tracking-[0.22em] text-[#C9A46A]">
                Atelier 3D
              </span>
            </div>
          </Link>

          {/* Desktop Navigation */}
          <nav className="hidden items-center gap-1 lg:flex">
            {NAV_LINKS.map((link) => {
              const isActive = activeAnchor === link.href;
              return (
                <Link
                  key={link.href}
                  href={link.href}
                  onClick={() => setActiveAnchor(link.href)}
                  className={cn(
                    'relative rounded-xl px-3.5 py-2 text-xs font-medium transition-colors',
                    isActive
                      ? 'text-[#E8D4B0]'
                      : 'text-[#A5A5AC] hover:text-[#F8F7F4]',
                  )}
                >
                  {isActive && (
                    <motion.span
                      layoutId="navbar-active-pill"
                      transition={{ type: 'spring', stiffness: 360, damping: 30 }}
                      className="absolute inset-0 -z-10 rounded-xl border border-[#C9A46A]/30 bg-[#C9A46A]/10"
                    />
                  )}
                  {link.label}
                </Link>
              );
            })}
          </nav>

          {/* Right Auth / Dashboard Actions */}
          <div className="hidden items-center gap-2.5 lg:flex">
            {!isLoading && user ? (
              <>
                <Link href={getDashboardPathForRole(user.role)}>
                  <Button size="sm" variant="secondary" className="rounded-xl">
                    <LayoutDashboard className="h-3.5 w-3.5 text-[#C9A46A]" />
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
                <Link href="/register">
                  <Button size="sm" className="rounded-xl px-4">
                    Get Started
                  </Button>
                </Link>
              </>
            )}
          </div>

          {/* Mobile Hamburger */}
          <button
            type="button"
            onClick={() => setMobileOpen(true)}
            aria-label="Open navigation menu"
            className="rounded-xl border border-white/10 bg-[#11131A]/80 p-2 text-[#F8F7F4] backdrop-blur-md hover:border-[#C9A46A]/50 lg:hidden"
          >
            <Menu className="h-5 w-5" />
          </button>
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
