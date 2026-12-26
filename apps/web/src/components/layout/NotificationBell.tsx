'use client';

import * as DropdownMenu from '@radix-ui/react-dropdown-menu';
import { Bell, CheckCheck } from 'lucide-react';
import Link from 'next/link';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { apiClient } from '@/lib/api-client';
import { cn, formatDate, getDashboardPathForRole } from '@/lib/utils';
import { useAuth } from '@/providers/auth-provider';

export function NotificationBell() {
  const { user } = useAuth();
  const queryClient = useQueryClient();

  const unreadQuery = useQuery({
    queryKey: ['notifications-unread'],
    queryFn: async () => (await apiClient.notifications.unreadCount()).data,
    enabled: Boolean(user),
    refetchInterval: 30_000,
  });

  const listQuery = useQuery({
    queryKey: ['notifications', 'dropdown'],
    queryFn: async () => (await apiClient.notifications.list({ limit: 8 })).data,
    enabled: Boolean(user),
  });

  const markReadMutation = useMutation({
    mutationFn: (id: string) => apiClient.notifications.markAsRead(id),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ['notifications'] });
      await queryClient.invalidateQueries({ queryKey: ['notifications-unread'] });
    },
  });

  const markAllMutation = useMutation({
    mutationFn: () => apiClient.notifications.markAllAsRead(),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ['notifications'] });
      await queryClient.invalidateQueries({ queryKey: ['notifications-unread'] });
    },
  });

  if (!user) return null;

  const unreadCount = unreadQuery.data?.unreadCount ?? 0;
  const items = listQuery.data ?? [];

  return (
    <DropdownMenu.Root>
      <DropdownMenu.Trigger asChild>
        <button
          type="button"
          aria-label="Notifications"
          className="relative inline-flex h-9 w-9 items-center justify-center rounded-xl border border-line bg-surface text-ink transition-colors hover:border-champagne/60 hover:bg-elevated"
        >
          <Bell className="h-4 w-4" />
          {unreadCount > 0 && (
            <span className="absolute -right-1 -top-1 flex h-4 min-w-[1rem] items-center justify-center rounded-full bg-champagne px-1 text-[10px] font-bold text-[#08090D]">
              {unreadCount > 9 ? '9+' : unreadCount}
            </span>
          )}
        </button>
      </DropdownMenu.Trigger>

      <DropdownMenu.Portal>
        <DropdownMenu.Content
          align="end"
          sideOffset={8}
          collisionPadding={12}
          className="z-50 max-h-[var(--radix-dropdown-menu-content-available-height)] w-80 max-w-[calc(100vw-24px)] overflow-y-auto overscroll-contain rounded-2xl border border-line-strong bg-surface p-2 text-ink shadow-2xl sm:w-96"
        >
          <div className="flex items-center justify-between border-b border-line px-3 py-2.5">
            <div>
              <p className="font-heading text-sm font-semibold text-ink">
                Notifications
              </p>
              <p className="text-[11px] text-ink-muted">
                {unreadCount} unread updates
              </p>
            </div>
            {unreadCount > 0 && (
              <button
                type="button"
                onClick={() => markAllMutation.mutate()}
                className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-xs font-medium text-accent-ink hover:bg-elevated"
              >
                <CheckCheck className="h-3.5 w-3.5" />
                Mark all read
              </button>
            )}
          </div>

          <div className="max-h-80 divide-y divide-line overflow-y-auto py-1">
            {items.length === 0 ? (
              <p className="px-4 py-8 text-center text-xs text-ink-muted">
                No notifications yet. Appointment updates appear here in real time.
              </p>
            ) : (
              items.map((item) => (
                <DropdownMenu.Item
                  key={item.id}
                  onSelect={() => {
                    if (!item.isRead) markReadMutation.mutate(item.id);
                  }}
                  className={cn(
                    'flex cursor-pointer flex-col gap-1 rounded-xl px-3 py-2.5 text-left outline-none transition-colors hover:bg-elevated',
                    !item.isRead && 'bg-champagne/10',
                  )}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-ink">
                      {item.title}
                    </span>
                    {!item.isRead && (
                      <span className="h-2 w-2 shrink-0 rounded-full bg-champagne" />
                    )}
                  </div>
                  <p className="line-clamp-2 text-xs leading-relaxed text-ink-muted">
                    {item.message}
                  </p>
                  <span className="text-[10px] text-ink-muted/80">
                    {formatDate(item.createdAt)}
                  </span>
                </DropdownMenu.Item>
              ))
            )}
          </div>

          <div className="border-t border-line pt-1.5">
            <Link
              href={getDashboardPathForRole(user.role)}
              className="block rounded-xl px-3 py-2 text-center text-xs font-semibold text-accent-ink hover:bg-elevated"
            >
              Open Workspace Notifications &rarr;
            </Link>
          </div>
        </DropdownMenu.Content>
      </DropdownMenu.Portal>
    </DropdownMenu.Root>
  );
}
