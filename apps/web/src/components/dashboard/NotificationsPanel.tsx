'use client';

import { Bell, Check, CheckCheck } from 'lucide-react';
import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { apiClient } from '@/lib/api-client';
import { cn, formatDate } from '@/lib/utils';

export function NotificationsPanel() {
  const [unreadOnly, setUnreadOnly] = useState(false);
  const queryClient = useQueryClient();

  const notifQuery = useQuery({
    queryKey: ['notifications', 'panel', unreadOnly],
    queryFn: () => apiClient.notifications.list({ limit: 30, unreadOnly }),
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

  const items = notifQuery.data?.data ?? [];
  const unreadCount = notifQuery.data?.meta?.unreadCount ?? 0;

  return (
    <Card>
      <CardHeader>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <CardTitle className="flex items-center gap-2">
              <Bell className="h-5 w-5 text-champagne" />
              Real-Time Notifications
            </CardTitle>
            <CardDescription>
              Live appointment and schedule updates delivered via Socket.IO
            </CardDescription>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setUnreadOnly((v) => !v)}
              className={cn(
                'rounded-xl border px-3 py-1.5 text-xs font-medium transition-colors',
                unreadOnly
                  ? 'border-champagne bg-champagne/15 text-accent-ink'
                  : 'border-line bg-canvas text-ink-muted hover:text-ink',
              )}
            >
              Unread Only ({unreadCount})
            </button>
            {unreadCount > 0 && (
              <Button
                type="button"
                size="sm"
                variant="outline"
                disabled={markAllMutation.isPending}
                onClick={() => markAllMutation.mutate()}
              >
                <CheckCheck className="h-3.5 w-3.5" />
                Mark All Read
              </Button>
            )}
          </div>
        </div>
      </CardHeader>
      <CardContent>
        {notifQuery.isLoading ? (
          <Skeleton className="h-44 w-full" />
        ) : items.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-line p-10 text-center text-sm text-ink-muted">
            {unreadOnly
              ? 'No unread notifications.'
              : 'No notifications recorded yet.'}
          </div>
        ) : (
          <div className="divide-y divide-line">
            {items.map((item) => (
              <div
                key={item.id}
                className={cn(
                  'flex flex-col justify-between gap-3 py-4 sm:flex-row sm:items-center',
                  !item.isRead && 'bg-champagne/5 -mx-3 rounded-xl px-3',
                )}
              >
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <span className="font-semibold text-sm text-ink">
                      {item.title}
                    </span>
                    {!item.isRead && <Badge variant="bronze">New</Badge>}
                  </div>
                  <p className="text-xs leading-relaxed text-ink-muted">
                    {item.message}
                  </p>
                  <p className="text-[11px] text-ink-muted/75">
                    {formatDate(item.createdAt)}
                  </p>
                </div>

                {!item.isRead && (
                  <Button
                    type="button"
                    size="sm"
                    variant="ghost"
                    onClick={() => markReadMutation.mutate(item.id)}
                    className="shrink-0"
                  >
                    <Check className="h-3.5 w-3.5" />
                    Mark Read
                  </Button>
                )}
              </div>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
