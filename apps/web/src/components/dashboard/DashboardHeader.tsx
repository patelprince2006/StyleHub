'use client';

import * as DropdownMenu from '@radix-ui/react-dropdown-menu';
import { AuthUser } from '@stylehub/shared';
import { ChevronDown, LogOut, Menu, User as UserIcon } from 'lucide-react';
import { SidebarNavItem } from '@/components/dashboard/Sidebar';
import { Badge } from '@/components/ui/badge';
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
    <header className="sticky top-0 z-30 flex h-20 items-center justify-between border-b border-white/10 bg-[#08090D]/85 px-4 backdrop-blur-xl sm:px-8">
      <div className="flex items-center gap-3">
        <button
          type="button"
          onClick={onOpenSidebar}
          className="rounded-xl border border-white/10 bg-[#11131A] p-2 text-[#F8F7F4] hover:border-[#C9A46A]/45 lg:hidden"
          aria-label="Open sidebar"
        >
          <Menu className="h-5 w-5" />
        </button>
        <div>
          <h1 className="font-heading text-xl font-semibold text-[#F8F7F4] sm:text-2xl">
            {title}
          </h1>
          <p className="hidden text-xs text-[#A5A5AC] sm:block">{subtitle}</p>
        </div>
      </div>

      <DropdownMenu.Root>
        <DropdownMenu.Trigger asChild>
          <button
            type="button"
            className="flex items-center gap-3 rounded-full border border-white/10 bg-[#11131A] py-1.5 pl-2 pr-3.5 transition-colors hover:border-[#C9A46A]/50"
          >
            <div className="flex h-8 w-8 items-center justify-center overflow-hidden rounded-full border border-[#C9A46A]/40 bg-[#171A23] text-[#C9A46A]">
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
              <p className="text-xs font-semibold text-[#F8F7F4]">{user.name}</p>
              <p className="text-[11px] text-[#A5A5AC]">{user.email}</p>
            </div>
            <ChevronDown className="h-4 w-4 text-[#A5A5AC]" />
          </button>
        </DropdownMenu.Trigger>

        <DropdownMenu.Portal>
          <DropdownMenu.Content
            align="end"
            sideOffset={8}
            className="z-50 w-64 rounded-2xl border border-white/15 bg-[#11131A] p-2 text-[#F8F7F4] shadow-2xl"
          >
            <div className="border-b border-white/10 px-3 py-2.5">
              <p className="text-sm font-semibold text-[#F8F7F4]">{user.name}</p>
              <p className="truncate text-xs text-[#A5A5AC]">{user.email}</p>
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
              className="mt-1 flex cursor-pointer items-center gap-2 rounded-xl px-3 py-2 text-sm text-[#F8F7F4] outline-none hover:bg-white/[0.06]"
            >
              <UserIcon className="h-4 w-4 text-[#C9A46A]" />
              Profile &amp; Settings
            </DropdownMenu.Item>
            <DropdownMenu.Item
              onSelect={() => void onLogout()}
              className="flex cursor-pointer items-center gap-2 rounded-xl px-3 py-2 text-sm text-rose-300 outline-none hover:bg-rose-500/10"
            >
              <LogOut className="h-4 w-4" />
              Sign Out
            </DropdownMenu.Item>
          </DropdownMenu.Content>
        </DropdownMenu.Portal>
      </DropdownMenu.Root>
    </header>
  );
}
