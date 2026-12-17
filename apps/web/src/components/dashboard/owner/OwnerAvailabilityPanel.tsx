'use client';

import {
  DAYS_OF_WEEK_ORDER,
  getTodayIstDateString,
  SalonDto,
  SalonOperationalStatus,
  WorkingHourInput,
} from '@stylehub/shared';
import { CalendarOff, Clock, Plus, Power, Trash2 } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { apiClient, ApiClientError } from '@/lib/api-client';
import { cn } from '@/lib/utils';
import { useToast } from '@/providers/toast-provider';

export function OwnerAvailabilityPanel({ salon }: { salon: SalonDto }) {
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const [status, setStatus] = useState<SalonOperationalStatus>(salon.operationalStatus);
  const [closureReason, setClosureReason] = useState(salon.manualClosureReason || '');
  const [slotInterval, setSlotInterval] = useState(salon.slotIntervalMinutes ?? 15);
  const [bufferMinutes, setBufferMinutes] = useState(salon.bufferMinutes ?? 0);
  const [cancelWindow, setCancelWindow] = useState(salon.cancellationWindowMinutes ?? 120);
  const [cancelPolicy, setCancelPolicy] = useState(salon.cancellationPolicy || '');

  const [hours, setHours] = useState<WorkingHourInput[]>(() =>
    DAYS_OF_WEEK_ORDER.map((day) => {
      const found = salon.workingHours?.find((h) => h.dayOfWeek === day);
      return {
        dayOfWeek: day,
        openingTime: found?.openingTime || '09:30',
        closingTime: found?.closingTime || '20:00',
        breakStart: found?.breakStart || '',
        breakEnd: found?.breakEnd || '',
        isClosed: found?.isClosed ?? false,
      };
    }),
  );

  const [holidayDate, setHolidayDate] = useState(() => getTodayIstDateString());
  const [holidayTitle, setHolidayTitle] = useState('');
  const [holidayClosed, setHolidayClosed] = useState(true);
  const [specialOpen, setSpecialOpen] = useState('10:00');
  const [specialClose, setSpecialClose] = useState('17:00');

  useEffect(() => {
    setStatus(salon.operationalStatus);
    setClosureReason(salon.manualClosureReason || '');
  }, [salon.operationalStatus, salon.manualClosureReason]);

  const holidaysQuery = useQuery({
    queryKey: ['salon-holidays', salon.id],
    queryFn: async () => (await apiClient.salons.getHolidays(salon.id)).data,
  });

  const refreshSalon = async () => {
    await queryClient.invalidateQueries({ queryKey: ['owner-salons'] });
    await queryClient.invalidateQueries({ queryKey: ['salon-holidays', salon.id] });
  };

  const statusMutation = useMutation({
    mutationFn: (nextStatus: SalonOperationalStatus) =>
      apiClient.salons.updateStatus(salon.id, {
        operationalStatus: nextStatus,
        manualClosureReason: nextStatus === SalonOperationalStatus.OPEN ? null : closureReason || null,
      }),
    onSuccess: async (res) => {
      setStatus(res.data.operationalStatus);
      toast({
        variant: 'success',
        title: 'Salon Status Updated',
        message: `Studio is now ${res.data.operationalStatus}.`,
      });
      await refreshSalon();
    },
    onError: (err) => {
      toast({
        variant: 'error',
        title: 'Status Update Failed',
        message: err instanceof ApiClientError ? err.message : 'Unable to update status.',
      });
    },
  });

  const scheduleMutation = useMutation({
    mutationFn: () =>
      apiClient.salons.update(salon.id, {
        slotIntervalMinutes: Number(slotInterval),
        bufferMinutes: Number(bufferMinutes),
        cancellationWindowMinutes: Number(cancelWindow),
        cancellationPolicy: cancelPolicy || null,
        workingHours: hours,
      }),
    onSuccess: async () => {
      toast({
        variant: 'success',
        title: 'Availability Rules Saved',
        message: 'Business hours, breaks, buffer, and policy updated.',
      });
      await refreshSalon();
    },
    onError: (err) => {
      toast({
        variant: 'error',
        title: 'Save Failed',
        message: err instanceof ApiClientError ? err.message : 'Please check break and opening times.',
      });
    },
  });

  const holidayMutation = useMutation({
    mutationFn: () =>
      apiClient.salons.upsertHoliday(salon.id, {
        date: holidayDate,
        title: holidayTitle,
        isClosed: holidayClosed,
        specialOpenTime: holidayClosed ? null : specialOpen,
        specialCloseTime: holidayClosed ? null : specialClose,
      }),
    onSuccess: async () => {
      setHolidayTitle('');
      toast({
        variant: 'success',
        title: 'Holiday / Special Hours Saved',
        message: 'Calendar availability updated automatically.',
      });
      await refreshSalon();
    },
    onError: (err) => {
      toast({
        variant: 'error',
        title: 'Could Not Save Holiday',
        message: err instanceof ApiClientError ? err.message : 'Invalid fields.',
      });
    },
  });

  const deleteHolidayMutation = useMutation({
    mutationFn: (hId: string) => apiClient.salons.deleteHoliday(salon.id, hId),
    onSuccess: async () => {
      toast({
        variant: 'info',
        title: 'Holiday removed',
        message: 'Standard weekly hours apply for that date.',
      });
      await refreshSalon();
    },
  });

  return (
    <div className="space-y-6">
      {/* Salon Open / Close / Temporary Closure Toggle */}
      <Card>
        <CardHeader>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <CardTitle className="flex items-center gap-2">
                <Power className="h-5 w-5 text-champagne" />
                Salon Open / Close Control
              </CardTitle>
              <CardDescription>
                Toggle manual status or automatic business-hours operation ({salon.statusLabel})
              </CardDescription>
            </div>
            <Badge
              variant={
                status === SalonOperationalStatus.OPEN ? 'bronze' : 'outline'
              }
            >
              {status}
            </Badge>
          </div>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex flex-wrap gap-2.5">
            {(
              [
                { value: SalonOperationalStatus.OPEN, label: 'Open (Follow Business Hours)' },
                { value: SalonOperationalStatus.TEMPORARILY_CLOSED, label: 'Temporarily Closed' },
                { value: SalonOperationalStatus.CLOSED, label: 'Closed' },
              ] as const
            ).map((opt) => (
              <button
                key={opt.value}
                type="button"
                disabled={statusMutation.isPending}
                onClick={() => statusMutation.mutate(opt.value)}
                className={cn(
                  'rounded-xl border px-4 py-2.5 text-xs font-semibold transition-colors',
                  status === opt.value
                    ? 'border-champagne bg-champagne text-[#08090D]'
                    : 'border-line bg-canvas text-ink-muted hover:text-ink',
                )}
              >
                {opt.label}
              </button>
            ))}
          </div>

          <div className="max-w-lg space-y-1.5">
            <Label>Closure Note (Shown to customers when closed)</Label>
            <Input
              value={closureReason}
              onChange={(e) => setClosureReason(e.target.value)}
              placeholder="e.g., Closed for staff training until 4:00 PM"
            />
          </div>
        </CardContent>
      </Card>

      {/* Weekly Schedule, Breaks, Buffer & Slot Interval */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Clock className="h-5 w-5 text-champagne" />
            Weekly Hours, Lunch Breaks &amp; Slot Rules (Asia/Kolkata)
          </CardTitle>
          <CardDescription>
            Available appointment slots are calculated automatically from these rules and worker schedules.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          <div className="grid gap-4 sm:grid-cols-3">
            <div className="space-y-1.5">
              <Label>Slot Interval (Minutes)</Label>
              <select
                value={slotInterval}
                onChange={(e) => setSlotInterval(Number(e.target.value))}
                className="h-11 w-full rounded-xl border border-line bg-surface px-3 text-sm text-ink focus:border-champagne focus:outline-none"
              >
                <option value={15}>Every 15 mins</option>
                <option value={30}>Every 30 mins</option>
                <option value={45}>Every 45 mins</option>
                <option value={60}>Every 60 mins</option>
              </select>
            </div>
            <div className="space-y-1.5">
              <Label>Buffer Between Bookings (Min)</Label>
              <Input
                type="number"
                min={0}
                max={60}
                value={bufferMinutes}
                onChange={(e) => setBufferMinutes(Number(e.target.value))}
              />
            </div>
            <div className="space-y-1.5">
              <Label>Cancellation Notice (Min)</Label>
              <Input
                type="number"
                min={0}
                max={1440}
                value={cancelWindow}
                onChange={(e) => setCancelWindow(Number(e.target.value))}
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <Label>Customer Cancellation Policy</Label>
            <Textarea
              value={cancelPolicy}
              onChange={(e) => setCancelPolicy(e.target.value)}
              placeholder="Free cancellation or reschedule up to 2 hours before appointment."
              className="min-h-[75px]"
            />
          </div>

          <div className="divide-y divide-line rounded-2xl border border-line bg-canvas">
            {hours.map((row, idx) => (
              <div
                key={row.dayOfWeek}
                className="grid items-center gap-3 px-4 py-3 text-xs lg:grid-cols-12"
              >
                <span className="font-semibold capitalize text-ink lg:col-span-2">
                  {row.dayOfWeek.toLowerCase()}
                </span>
                <label className="flex items-center gap-2 lg:col-span-2">
                  <input
                    type="checkbox"
                    checked={row.isClosed}
                    onChange={(e) => {
                      const next = [...hours];
                      next[idx] = { ...next[idx], isClosed: e.target.checked };
                      setHours(next);
                    }}
                  />
                  Closed
                </label>
                <div className="flex items-center gap-1.5 lg:col-span-4">
                  <span className="text-ink-muted">Open:</span>
                  <Input
                    type="time"
                    disabled={row.isClosed}
                    value={row.openingTime}
                    onChange={(e) => {
                      const next = [...hours];
                      next[idx] = { ...next[idx], openingTime: e.target.value };
                      setHours(next);
                    }}
                    className="h-9 text-xs"
                  />
                  <span>–</span>
                  <Input
                    type="time"
                    disabled={row.isClosed}
                    value={row.closingTime}
                    onChange={(e) => {
                      const next = [...hours];
                      next[idx] = { ...next[idx], closingTime: e.target.value };
                      setHours(next);
                    }}
                    className="h-9 text-xs"
                  />
                </div>
                <div className="flex items-center gap-1.5 lg:col-span-4">
                  <span className="text-ink-muted">Break:</span>
                  <Input
                    type="time"
                    disabled={row.isClosed}
                    value={row.breakStart || ''}
                    onChange={(e) => {
                      const next = [...hours];
                      next[idx] = { ...next[idx], breakStart: e.target.value };
                      setHours(next);
                    }}
                    className="h-9 text-xs"
                  />
                  <span>–</span>
                  <Input
                    type="time"
                    disabled={row.isClosed}
                    value={row.breakEnd || ''}
                    onChange={(e) => {
                      const next = [...hours];
                      next[idx] = { ...next[idx], breakEnd: e.target.value };
                      setHours(next);
                    }}
                    className="h-9 text-xs"
                  />
                </div>
              </div>
            ))}
          </div>

          <Button
            onClick={() => scheduleMutation.mutate()}
            disabled={scheduleMutation.isPending}
          >
            {scheduleMutation.isPending ? 'Saving...' : 'Save Availability Settings'}
          </Button>
        </CardContent>
      </Card>

      {/* Holidays, Blocked Dates & Special Opening Hours */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <CalendarOff className="h-5 w-5 text-champagne" />
            Holidays, Blocked Dates &amp; Special Opening Hours
          </CardTitle>
          <CardDescription>
            Override weekly hours for festivals, holidays, or special extended hours.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-5">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              holidayMutation.mutate();
            }}
            className="grid gap-3 rounded-2xl border border-line bg-elevated p-4 sm:grid-cols-12 sm:items-end"
          >
            <div className="space-y-1.5 sm:col-span-3">
              <Label>Date</Label>
              <Input
                type="date"
                required
                value={holidayDate}
                onChange={(e) => setHolidayDate(e.target.value)}
              />
            </div>
            <div className="space-y-1.5 sm:col-span-4">
              <Label>Title / Reason</Label>
              <Input
                required
                value={holidayTitle}
                onChange={(e) => setHolidayTitle(e.target.value)}
                placeholder="Diwali Holiday / Maintenance"
              />
            </div>
            <div className="space-y-1.5 sm:col-span-3">
              <Label>Mode</Label>
              <select
                value={holidayClosed ? 'closed' : 'special'}
                onChange={(e) => setHolidayClosed(e.target.value === 'closed')}
                className="h-11 w-full rounded-xl border border-line bg-surface px-3 text-sm text-ink"
              >
                <option value="closed">Full Day Closed</option>
                <option value="special">Special Hours</option>
              </select>
            </div>
            <div className="sm:col-span-2">
              <Button type="submit" className="w-full" disabled={holidayMutation.isPending}>
                <Plus className="h-4 w-4" />
                Save
              </Button>
            </div>
            {!holidayClosed && (
              <div className="flex items-center gap-2 sm:col-span-12">
                <Label>Special Hours:</Label>
                <Input
                  type="time"
                  value={specialOpen}
                  onChange={(e) => setSpecialOpen(e.target.value)}
                  className="w-36"
                />
                <span>to</span>
                <Input
                  type="time"
                  value={specialClose}
                  onChange={(e) => setSpecialClose(e.target.value)}
                  className="w-36"
                />
              </div>
            )}
          </form>

          <div className="divide-y divide-line">
            {(holidaysQuery.data ?? []).map((h) => (
              <div
                key={h.id}
                className="flex items-center justify-between py-3 text-sm"
              >
                <div>
                  <p className="font-semibold text-ink">{h.title}</p>
                  <p className="text-xs text-ink-muted">
                    {h.date} ·{' '}
                    {h.isClosed
                      ? 'Closed all day'
                      : `Special hours ${h.specialOpenTime} – ${h.specialCloseTime}`}
                  </p>
                </div>
                <Button
                  size="sm"
                  variant="ghost"
                  onClick={() => deleteHolidayMutation.mutate(h.id)}
                >
                  <Trash2 className="h-4 w-4 text-rose-500" />
                </Button>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
