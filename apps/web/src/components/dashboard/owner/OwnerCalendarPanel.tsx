'use client';

import { BookingStatus, getTodayIstDateString } from '@stylehub/shared';
import { Calendar as CalendarIcon, Clock, User } from 'lucide-react';
import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Skeleton } from '@/components/ui/skeleton';
import { apiClient } from '@/lib/api-client';
import { formatINR, formatLocalYyyyMmDd, getBookingStatusBadgeStyle } from '@/lib/utils';

export function OwnerCalendarPanel({ salonId }: { salonId: string }) {
  const [selectedDate, setSelectedDate] = useState(() => getTodayIstDateString());

  const dayBookingsQuery = useQuery({
    queryKey: ['salon-bookings', 'calendar', salonId, selectedDate],
    queryFn: async () =>
      (
        await apiClient.bookings.getSalonBookings(salonId, {
          date: selectedDate,
          limit: 100,
        })
      ).data,
    enabled: Boolean(salonId && selectedDate),
  });

  const bookings = dayBookingsQuery.data ?? [];
  const activeCount = bookings.filter(
    (b) => b.status === BookingStatus.PENDING || b.status === BookingStatus.ACCEPTED,
  ).length;

  return (
    <Card>
      <CardHeader>
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <CardTitle className="flex items-center gap-2">
              <CalendarIcon className="h-5 w-5 text-champagne" />
              Studio Appointment Calendar
            </CardTitle>
            <CardDescription>
              Daily Asia/Kolkata (IST) schedule · {formatLocalYyyyMmDd(selectedDate)} ({activeCount} active)
            </CardDescription>
          </div>
          <Input
            type="date"
            value={selectedDate}
            onChange={(e) => setSelectedDate(e.target.value)}
            className="w-44"
          />
        </div>
      </CardHeader>
      <CardContent>
        {dayBookingsQuery.isLoading ? (
          <Skeleton className="h-56 w-full" />
        ) : bookings.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-line p-10 text-center text-sm text-ink-muted">
            No appointments scheduled for {formatLocalYyyyMmDd(selectedDate)}.
          </div>
        ) : (
          <div className="space-y-3">
            {bookings.map((b) => (
              <div
                key={b.id}
                className="flex flex-col justify-between gap-3 rounded-2xl border border-line bg-canvas p-4 sm:flex-row sm:items-center"
              >
                <div className="flex items-center gap-4">
                  <div className="rounded-xl border border-champagne/35 bg-champagne/10 px-3 py-2 text-center">
                    <p className="font-mono text-sm font-bold text-accent-ink">
                      {b.startTimeLocal}
                    </p>
                    <p className="font-mono text-[10px] text-ink-muted">
                      to {b.endTimeLocal}
                    </p>
                  </div>
                  <div>
                    <p className="font-heading text-base font-semibold text-ink">
                      {b.serviceNameSnapshot} · {formatINR(b.priceSnapshot)}
                    </p>
                    <p className="mt-0.5 flex items-center gap-1.5 text-xs text-ink-muted">
                      <User className="h-3.5 w-3.5 text-champagne" />
                      Client: {b.customer?.name} · Stylist: {b.worker?.user?.name}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-3">
                  <span className="inline-flex items-center gap-1 text-xs text-ink-muted">
                    <Clock className="h-3.5 w-3.5" />
                    {b.durationSnapshot}m
                  </span>
                  <Badge className={getBookingStatusBadgeStyle(b.status)}>
                    {b.status}
                  </Badge>
                </div>
              </div>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
