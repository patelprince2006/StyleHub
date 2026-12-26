'use client';

import * as DropdownMenu from '@radix-ui/react-dropdown-menu';
import { AuthUser } from '@stylehub/shared';
import { ChevronDown, LogOut, Menu, User as UserIcon } from 'lucide-react';
import { SidebarNavItem } from '@/components/dashboard/Sidebar';
import { NotificationBell } from '@/components/layout/NotificationBell';
import { Badge } from '@/components/ui/badge';
import { ThemeToggle } from '@/components/ui/theme-toggle';
import { formatRoleLabel } from '@/lib/utils';

interface DashboardHeaderProps {
  title: string;
  subtitle: string;
  user: AuthUser;
  navItems: SidebarNavItem[];
  onTabChange: (id: string) => void;
  onOpenSidebar: () => void;
  onLogout: () => Promise<void>;
}

export function DashboardHeader({
  title,
  subtitle,
  user,
  navItems,
  onTabChange,
  onOpenSidebar,
  onLogout,
}: DashboardHeaderProps) {
  return (
    <header className="sticky top-0 z-30 flex h-20 items-center justify-between border-b border-line bg-canvas/90 px-4 backdrop-blur-md sm:px-8">
      <div className="flex min-w-0 items-center gap-2 sm:gap-3">
        <button
          type="button"
          onClick={onOpenSidebar}
          className="grid h-11 w-11 shrink-0 place-items-center rounded-xl border border-line bg-surface text-ink hover:border-champagne/45 lg:hidden"
          aria-label="Open sidebar"
        >
          <Menu className="h-5 w-5" />
        </button>
        <div className="min-w-0">
          <h1 className="line-clamp-2 font-heading text-base font-semibold text-ink sm:text-2xl">
            {title}
          </h1>
          <p className="hidden text-xs text-ink-muted sm:block">{subtitle}</p>
        </div>
      </div>

      <div className="flex shrink-0 items-center gap-1 sm:gap-3">
        <ThemeToggle />
        <NotificationBell />

        <DropdownMenu.Root>
          <DropdownMenu.Trigger asChild>
            <button
              type="button"
              className="flex items-center gap-3 rounded-full border border-line bg-surface py-1.5 pl-2 pr-3.5 transition-colors hover:border-champagne/50"
            >
              <div className="flex h-8 w-8 items-center justify-center overflow-hidden rounded-full border border-champagne/40 bg-elevated text-champagne">
                {user.profileImage ? (
                  <img
                    src={user.profileImage}
                    alt={user.name}
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <UserIcon className="h-4 w-4" />
                )}
              </div>
              <div className="hidden text-left sm:block">
                <p className="max-w-40 truncate text-xs font-semibold text-ink">{user.name}</p>
                <p className="max-w-40 truncate text-[11px] text-ink-muted">{user.email}</p>
              </div>
              <ChevronDown className="h-4 w-4 text-ink-muted" />
            </button>
          </DropdownMenu.Trigger>

          <DropdownMenu.Portal>
            <DropdownMenu.Content
              align="end"
              sideOffset={8}
              className="z-50 w-64 rounded-2xl border border-line-strong bg-surface p-2 text-ink shadow-2xl"
            >
              <div className="border-b border-line px-3 py-2.5">
                <p className="text-sm font-semibold text-ink">{user.name}</p>
                <p className="truncate text-xs text-ink-muted">{user.email}</p>
                <Badge variant="bronze" className="mt-2">
                  {formatRoleLabel(user.role)}
                </Badge>
              </div>
              <DropdownMenu.Item
                onSelect={() => {
                  const settingsTab = navItems.find(
                    (i) => i.id.includes('settings') || i.id.includes('profile'),
                  );
                  if (settingsTab) onTabChange(settingsTab.id);
                }}
                className="mt-1 flex cursor-pointer items-center gap-2 rounded-xl px-3 py-2 text-sm text-ink outline-none hover:bg-elevated"
              >
                <UserIcon className="h-4 w-4 text-champagne" />
                Profile &amp; Settings
              </DropdownMenu.Item>
              <DropdownMenu.Item
                onSelect={() => void onLogout()}
                className="flex cursor-pointer items-center gap-2 rounded-xl px-3 py-2 text-sm text-rose-600 dark:text-rose-300 outline-none hover:bg-rose-500/10"
              >
                <LogOut className="h-4 w-4" />
                Sign Out
              </DropdownMenu.Item>
            </DropdownMenu.Content>
          </DropdownMenu.Portal>
        </DropdownMenu.Root>
      </div>
    </header>
  );
}
