'use client';

import { Home, LogOut, Scissors, X } from 'lucide-react';
import Link from 'next/link';
import { ReactNode } from 'react';
import { cn, formatRoleLabel } from '@/lib/utils';
import { UserRole } from '@stylehub/shared';

export interface SidebarNavItem {
  id: string;
  label: string;
  icon: ReactNode;
  badge?: string | number;
}

interface SidebarProps {
  role: UserRole;
  navItems: SidebarNavItem[];
  activeTab: string;
  onTabChange: (id: string) => void;
  onLogout: () => Promise<void>;
  onCloseMobile?: () => void;
}

export function Sidebar({
  role,
  navItems,
  activeTab,
  onTabChange,
  onLogout,
  onCloseMobile,
}: SidebarProps) {
  return (
    <div className="flex h-full flex-col justify-between p-5">
      <div>
        <div className="mb-8 flex items-center justify-between px-2">
          <Link href="/" className="flex items-center gap-2.5">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-[#C9A46A]/40 bg-[#171A23] text-[#C9A46A]">
              <Scissors className="h-5 w-5" />
            </div>
            <div>
              <p className="font-heading text-xl font-semibold text-[#F8F7F4]">
                StyleHub
              </p>
              <p className="text-[10px] uppercase tracking-[0.18em] text-[#C9A46A]">
                {formatRoleLabel(role)}
              </p>
            </div>
          </Link>

          {onCloseMobile && (
            <button
              type="button"
              onClick={onCloseMobile}
              aria-label="Close sidebar"
              className="rounded-lg p-1.5 text-[#A5A5AC] hover:bg-white/10 hover:text-white lg:hidden"
            >
              <X className="h-5 w-5" />
            </button>
          )}
        </div>

        <p className="mb-2.5 px-3 text-[10px] font-semibold uppercase tracking-[0.2em] text-[#A5A5AC]/70">
          Workspace
        </p>

        <nav className="space-y-1.5" aria-label="Dashboard Navigation">
          {navItems.map((item) => {
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  onTabChange(item.id);
                  onCloseMobile?.();
                }}
                className={cn(
                  'flex w-full items-center justify-between rounded-xl px-3.5 py-2.5 text-sm font-medium transition-all',
                  isActive
                    ? 'border border-[#C9A46A]/40 bg-[#C9A46A]/15 text-[#E8D4B0] shadow-[0_6px_24px_rgba(201,164,106,0.12)]'
                    : 'border border-transparent text-[#A5A5AC] hover:bg-white/[0.04] hover:text-[#F8F7F4]',
                )}
              >
                <span className="flex items-center gap-3">
                  <span className={cn(isActive ? 'text-[#C9A46A]' : 'text-[#A5A5AC]')}>
                    {item.icon}
                  </span>
                  {item.label}
                </span>
                {item.badge !== undefined && (
                  <span
                    className={cn(
                      'rounded-full px-2 py-0.5 text-xs font-semibold',
                      isActive
                        ? 'bg-[#C9A46A] text-[#08090D]'
                        : 'bg-white/[0.08] text-[#F8F7F4]',
                    )}
                  >
                    {item.badge}
                  </span>
                )}
              </button>
            );
          })}
        </nav>
      </div>

      <div className="space-y-1.5 border-t border-white/10 pt-4">
        <Link
          href="/"
          className="flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm text-[#A5A5AC] transition-colors hover:bg-white/[0.04] hover:text-[#F8F7F4]"
        >
          <Home className="h-4 w-4 text-[#C9A46A]" />
          Public Website
        </Link>
        <button
          type="button"
          onClick={() => void onLogout()}
          className="flex w-full items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm text-rose-300 transition-colors hover:bg-rose-500/10"
        >
          <LogOut className="h-4 w-4" />
          Sign Out
        </button>
      </div>
    </div>
  );
}
