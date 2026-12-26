'use client';

import { UserRole } from '@stylehub/shared';
import { ShieldAlert } from 'lucide-react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ReactNode, useEffect, useState } from 'react';
import { DashboardHeader } from '@/components/dashboard/DashboardHeader';
import { Sidebar, SidebarNavItem } from '@/components/dashboard/Sidebar';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { formatRoleLabel, getDashboardPathForRole } from '@/lib/utils';
import { useAuth } from '@/providers/auth-provider';

export type { SidebarNavItem };

interface DashboardShellProps {
  allowedRoles: UserRole[];
  title: string;
  subtitle: string;
  navItems: SidebarNavItem[];
  activeTab: string;
  onTabChange: (id: string) => void;
  children: ReactNode;
}

export function DashboardShell({
  allowedRoles,
  title,
  subtitle,
  navItems,
  activeTab,
  onTabChange,
  children,
}: DashboardShellProps) {
  const { user, isLoading, logout } = useAuth();
  const router = useRouter();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  useEffect(() => {
    if (!isLoading && !user) {
      router.replace('/login');
    }
  }, [isLoading, user, router]);

  if (isLoading) {
    return (
      <div className="flex min-h-screen bg-canvas">
        <div className="hidden w-72 border-r border-line bg-surface p-6 lg:block">
          <Skeleton className="mb-8 h-10 w-40" />
          <div className="space-y-3">
            <Skeleton className="h-11 w-full" />
            <Skeleton className="h-11 w-full" />
            <Skeleton className="h-11 w-full" />
          </div>
        </div>
        <div className="flex-1 p-8">
          <Skeleton className="mb-6 h-14 w-full" />
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            <Skeleton className="h-32 w-full" />
            <Skeleton className="h-32 w-full" />
            <Skeleton className="h-32 w-full" />
            <Skeleton className="h-32 w-full" />
          </div>
        </div>
      </div>
    );
  }

  if (!user) {
    return null;
  }

  if (!allowedRoles.includes(user.role)) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-canvas px-4">
        <div className="luxury-card max-w-md p-8 text-center">
          <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl border border-rose-500/30 bg-rose-500/10 text-rose-500 dark:text-rose-300">
            <ShieldAlert className="h-7 w-7" />
          </div>
          <h1 className="font-heading text-2xl font-semibold text-ink">
            Access Restricted
          </h1>
          <p className="mt-2 text-sm text-ink-muted">
            Your account role ({formatRoleLabel(user.role)}) does not have permission to view this workspace.
          </p>
          <div className="mt-6 flex justify-center gap-3">
            <Link href={getDashboardPathForRole(user.role)}>
              <Button>Go to My Dashboard</Button>
            </Link>
            <Link href="/">
              <Button variant="outline">Back Home</Button>
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="flex min-h-screen bg-canvas text-ink">
      {/* Desktop Sidebar */}
      <aside className="hidden w-72 shrink-0 border-r border-line bg-surface lg:block">
        <div className="sticky top-0 h-screen overflow-y-auto">
          <Sidebar
            role={user.role}
            navItems={navItems}
            activeTab={activeTab}
            onTabChange={onTabChange}
            onLogout={logout}
          />
        </div>
      </aside>

      {/* Mobile Drawer */}
      {sidebarOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-black/60 backdrop-blur-sm"
            onClick={() => setSidebarOpen(false)}
          />
          <aside className="relative z-10 h-full w-72 max-w-[92vw] overflow-y-auto overscroll-contain border-r border-line bg-surface shadow-2xl">
            <Sidebar
              role={user.role}
              navItems={navItems}
              activeTab={activeTab}
              onTabChange={onTabChange}
              onLogout={logout}
              onCloseMobile={() => setSidebarOpen(false)}
            />
          </aside>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex min-w-0 flex-1 flex-col">
        <DashboardHeader
          title={title}
          subtitle={subtitle}
          user={user}
          navItems={navItems}
          onTabChange={onTabChange}
          onOpenSidebar={() => setSidebarOpen(true)}
          onLogout={logout}
        />

        <main className="mx-auto w-full max-w-7xl flex-1 p-4 sm:p-8">
          {children}
        </main>
      </div>
    </div>
  );
}
