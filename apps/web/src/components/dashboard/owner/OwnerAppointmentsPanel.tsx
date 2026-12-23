'use client';

import {
  BookingDto,
  BookingStatus,
  getTodayIstDateString,
} from '@stylehub/shared';
import {
  CheckCircle2,
  Clock,
  LayoutGrid,
  Phone,
  RefreshCw,
  Table as TableIcon,
  User,
  XCircle,
} from 'lucide-react';
import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Skeleton } from '@/components/ui/skeleton';
import { Textarea } from '@/components/ui/textarea';
import { apiClient, ApiClientError } from '@/lib/api-client';
import {
  cn,
  formatDate,
  formatINR,
  formatLocalYyyyMmDd,
  getBookingStatusBadgeStyle,
} from '@/lib/utils';
import { useToast } from '@/providers/toast-provider';

interface OwnerAppointmentsPanelProps {
  salonId: string;
}

export function OwnerAppointmentsPanel({ salonId }: OwnerAppointmentsPanelProps) {
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const [viewMode, setViewMode] = useState<'table' | 'cards'>('table');
  const [statusFilter, setStatusFilter] = useState<BookingStatus | ''>('');
  const [dateFilter, setDateFilter] = useState('');
  const [rejectTarget, setRejectTarget] = useState<BookingDto | null>(null);
  const [rejectReason, setRejectReason] = useState('');
  const [reschedTarget, setReschedTarget] = useState<BookingDto | null>(null);
  const [reschedDate, setReschedDate] = useState(() => getTodayIstDateString());
  const [stylist, setStylist] = useState('');
  const [reschedTime, setReschedTime] = useState('');

  const bookingsQuery = useQuery({
    queryKey: ['salon-bookings', salonId, statusFilter, dateFilter],
    queryFn: async () =>
      (
        await apiClient.bookings.getSalonBookings(salonId, {
          status: statusFilter || undefined,
          date: dateFilter || undefined,
          limit: 60,
        })
      ).data,
    enabled: Boolean(salonId),
  });

  const reschedAvailQuery = useQuery({
    queryKey: [
      'owner-resched-avail',
      salonId,
      reschedDate,
      reschedTarget?.serviceId,
      reschedTarget?.id,
    ],
    queryFn: async () =>
      (
        await apiClient.bookings.alternatives(reschedTarget!.id, reschedDate)
      ).data,
    enabled: Boolean(reschedTarget && reschedDate),
  });

  const refreshBookings = async () => {
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: ['salon-bookings'] }),
      queryClient.invalidateQueries({ queryKey: ['salon-overview'] }),
    ]);
  };

  const acceptMutation = useMutation({
    mutationFn: (id: string) => apiClient.bookings.accept(id),
    onSuccess: async () => {
      toast({
        variant: 'success',
        title: 'Appointment Accepted',
        message: 'Customer notified in real time.',
      });
      await refreshBookings();
    },
    onError: (err) => {
      toast({
        variant: 'error',
        title: 'Action Failed',
        message: err instanceof ApiClientError ? err.message : 'Unable to accept booking.',
      });
    },
  });

  const rejectMutation = useMutation({
    mutationFn: ({ id, reason }: { id: string; reason: string }) =>
      apiClient.bookings.reject(id, { reason }),
    onSuccess: async () => {
      setRejectTarget(null);
      setRejectReason('');
      toast({
        variant: 'info',
        title: 'Appointment Rejected',
        message: 'Customer notified with your reason.',
      });
      await refreshBookings();
    },
    onError: (err) => {
      toast({
        variant: 'error',
        title: 'Action Failed',
        message: err instanceof ApiClientError ? err.message : 'Unable to reject booking.',
      });
    },
  });

  const cancelMutation = useMutation({
    mutationFn: (id: string) =>
      apiClient.bookings.cancel(id, { reason: 'Cancelled by salon' }),
    onSuccess: async () => {
      toast({
        variant: 'info',
        title: 'Appointment Cancelled',
        message: 'The customer has been notified of the cancellation.',
      });
      await refreshBookings();
    },
  });

  const missed = useMutation({
    mutationFn: apiClient.bookings.noShow,
    onSuccess: refreshBookings,
    onError: (err) => toast({ variant:'error',title:'Cannot record a missed appointment',message:err.message }),
  });

  const completeMutation = useMutation({
    mutationFn: (id: string) => apiClient.bookings.complete(id),
    onSuccess: async () => {
      toast({
        variant: 'success',
        title: 'Marked Completed',
        message: 'Earnings updated and customer invited to leave a review.',
      });
      await refreshBookings();
    },
  });

  const reschedMutation = useMutation({
    mutationFn: () =>
      apiClient.bookings.reschedule(reschedTarget!.id, {
        bookingDate: reschedDate,
        startTime: reschedTime,
        workerId: stylist,
      }),
    onSuccess: async () => {
      setReschedTarget(null);
      setReschedTime('');
      toast({
        variant: 'success',
        title: 'Change proposed',
        message: 'The current booking stays in place until the customer agrees.',
      });
      await refreshBookings();
    },
    onError: (err) => {
      toast({
        variant: 'error',
        title: 'Reschedule Failed',
        message: err instanceof ApiClientError ? err.message : 'Slot unavailable.',
      });
    },
  });

  const bookings = bookingsQuery.data ?? [];

  const renderActions = (b: BookingDto) => (
    <div className="flex flex-wrap justify-end gap-1.5">
      {b.status === BookingStatus.PENDING && (
        <Button
          size="sm"
          disabled={acceptMutation.isPending}
          onClick={() => acceptMutation.mutate(b.id)}
        >
          <CheckCircle2 className="h-3.5 w-3.5" />
          Accept
        </Button>
      )}
      {b.status === BookingStatus.ACCEPTED && (
        <Button
          size="sm"
          disabled={completeMutation.isPending}
          onClick={() => completeMutation.mutate(b.id)}
        >
          <CheckCircle2 className="h-3.5 w-3.5" />
          Complete
        </Button>
      )}
      {b.status===BookingStatus.ACCEPTED && Date.parse(b.endTimeUtc)<=Date.now() && (
        <Button size="sm" variant="outline" disabled={missed.isPending} onClick={()=>{if(window.confirm('Record a missed appointment? Applied benefits will stay used.')) missed.mutate(b.id)}}>No-show</Button>
      )}
      {(b.status === BookingStatus.PENDING || b.status === BookingStatus.ACCEPTED) && (
        <>
          <Button
            size="sm"
            variant="outline"
            onClick={() => {
              setReschedTarget(b);
              setReschedDate(b.bookingDate);
              setReschedTime('');
            }}
          >
            <RefreshCw className="h-3.5 w-3.5" />
            Reschedule
          </Button>
          <Button
            size="sm"
            variant="outline"
            onClick={() => setRejectTarget(b)}
          >
            <XCircle className="h-3.5 w-3.5 text-rose-500" />
            Reject
          </Button>
          <Button
            size="sm"
            variant="destructive"
            onClick={() => cancelMutation.mutate(b.id)}
          >
            Cancel
          </Button>
        </>
      )}
    </div>
  );

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
            <div>
              <CardTitle>Appointment Management</CardTitle>
              <CardDescription>
                Accept, reject, reschedule, cancel, or complete studio appointments in real time
              </CardDescription>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value as BookingStatus | '')}
                className="h-10 rounded-xl border border-line bg-canvas px-3 text-xs text-ink focus:border-champagne focus:outline-none"
              >
                <option value="">All Statuses</option>
                <option value={BookingStatus.PENDING}>Pending</option>
                <option value={BookingStatus.ACCEPTED}>Accepted</option>
                <option value={BookingStatus.COMPLETED}>Completed</option>
                <option value={BookingStatus.CANCELLED}>Cancelled</option>
                <option value={BookingStatus.REJECTED}>Rejected</option>
              </select>

              <Input
                type="date"
                value={dateFilter}
                onChange={(e) => setDateFilter(e.target.value)}
                className="h-10 w-40 text-xs"
              />
              {dateFilter && (
                <Button
                  size="sm"
                  variant="ghost"
                  onClick={() => setDateFilter('')}
                >
                  Clear Date
                </Button>
              )}

              <div className="flex rounded-xl border border-line bg-canvas p-0.5">
                <button
                  type="button"
                  onClick={() => setViewMode('table')}
                  className={cn(
                    'rounded-lg px-2.5 py-1.5 text-xs font-medium',
                    viewMode === 'table'
                      ? 'bg-champagne text-[#08090D]'
                      : 'text-ink-muted',
                  )}
                >
                  <TableIcon className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => setViewMode('cards')}
                  className={cn(
                    'rounded-lg px-2.5 py-1.5 text-xs font-medium',
                    viewMode === 'cards'
                      ? 'bg-champagne text-[#08090D]'
                      : 'text-ink-muted',
                  )}
                >
                  <LayoutGrid className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          </div>
        </CardHeader>

        <CardContent>
          {bookingsQuery.isLoading ? (
            <Skeleton className="h-56 w-full" />
          ) : bookings.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-line p-10 text-center text-sm text-ink-muted">
              No appointments match the selected filter.
            </div>
          ) : viewMode === 'table' ? (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b border-line text-xs uppercase tracking-wider text-ink-muted">
                    <th className="py-3 pr-4">Customer</th>
                    <th className="py-3 pr-4">Service &amp; Stylist</th>
                    <th className="py-3 pr-4">Date &amp; Time (IST)</th>
                    <th className="py-3 pr-4">Booked</th>
                    <th className="py-3 pr-4">Status</th>
                    <th className="py-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-line">
                  {bookings.map((b) => (
                    <tr key={b.id} className="hover:bg-elevated/50">
                      <td className="py-4 pr-4">
                        <p className="font-semibold text-ink">{b.customer?.name}</p>
                        <p className="text-xs text-ink-muted">
                          {b.customer?.phone || b.customer?.email}
                        </p>
                      </td>
                      <td className="py-4 pr-4">
                        <p className="font-medium text-ink">
                          {b.serviceNameSnapshot} ({formatINR(b.priceSnapshot)})
                        </p>
                        <p className="text-xs text-accent-ink">
                          Stylist: {b.worker?.user?.name}
                        </p>
                      </td>
                      <td className="py-4 pr-4 text-xs text-ink">
                        <p className="font-medium">
                          {formatLocalYyyyMmDd(b.bookingDate)}
                        </p>
                        <p className="text-ink-muted">
                          {b.startTimeLocal} – {b.endTimeLocal} IST
                        </p>
                      </td>
                      <td className="py-4 pr-4 text-xs text-ink-muted">
                        {formatDate(b.createdAt)}
                      </td>
                      <td className="py-4 pr-4">
                        <Badge className={getBookingStatusBadgeStyle(b.status)}>
                          {b.status}
                        </Badge>
                      </td>
                      <td className="py-4 text-right">{renderActions(b)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <div className="grid gap-4 md:grid-cols-2">
              {bookings.map((b) => (
                <div
                  key={b.id}
                  className="flex flex-col justify-between gap-4 rounded-2xl border border-line bg-canvas p-5"
                >
                  <div className="space-y-2.5">
                    <div className="flex items-center justify-between">
                      <Badge className={getBookingStatusBadgeStyle(b.status)}>
                        {b.status}
                      </Badge>
                      <span className="font-mono text-xs text-ink-muted">
                        {b.bookingCode}
                      </span>
                    </div>
                    <div>
                      <h4 className="font-heading text-base font-semibold text-ink">
                        {b.serviceNameSnapshot} · {formatINR(b.priceSnapshot)}
                      </h4>
                      <p className="mt-1 flex items-center gap-1.5 text-xs text-ink">
                        <User className="h-3.5 w-3.5 text-champagne" />
                        {b.customer?.name} ·{' '}
                        <Phone className="h-3 w-3 text-ink-muted" />{' '}
                        {b.customer?.phone || b.customer?.email}
                      </p>
                      <p className="mt-1 text-xs text-accent-ink">
                        Assigned Stylist: {b.worker?.user?.name}
                      </p>
                    </div>
                    <div className="flex flex-wrap gap-3 text-xs text-ink-muted">
                      <span className="inline-flex items-center gap-1">
                        <Clock className="h-3.5 w-3.5 text-champagne" />
                        {formatLocalYyyyMmDd(b.bookingDate)} · {b.startTimeLocal}–
                        {b.endTimeLocal} IST
                      </span>
                      <span>Created {formatDate(b.createdAt)}</span>
                    </div>
                  </div>
                  <div className="border-t border-line pt-3">{renderActions(b)}</div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Reject Modal */}
      <Dialog
        open={Boolean(rejectTarget)}
        onOpenChange={(o) => !o && setRejectTarget(null)}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Reject Appointment</DialogTitle>
            <DialogDescription>
              Provide a brief reason for {rejectTarget?.customer?.name}. They will receive a real-time notification.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div className="space-y-1.5">
              <Label>Rejection Reason (min 5 chars)</Label>
              <Textarea
                value={rejectReason}
                onChange={(e) => setRejectReason(e.target.value)}
                placeholder="e.g., Stylist is unavailable for this time slot."
              />
            </div>
            <div className="flex justify-end gap-2">
              <Button variant="outline" onClick={() => setRejectTarget(null)}>
                Cancel
              </Button>
              <Button
                variant="destructive"
                disabled={rejectReason.trim().length < 5 || rejectMutation.isPending}
                onClick={() =>
                  rejectTarget &&
                  rejectMutation.mutate({
                    id: rejectTarget.id,
                    reason: rejectReason.trim(),
                  })
                }
              >
                Confirm Rejection
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* Reschedule Modal */}
      <Dialog
        open={Boolean(reschedTarget)}
        onOpenChange={(o) => !o && setReschedTarget(null)}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Reschedule Appointment</DialogTitle>
            <DialogDescription>
              Select a new available date and slot in Asia/Kolkata.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div className="space-y-1.5">
              <Label>Date</Label>
              <Input
                type="date"
                min={getTodayIstDateString()}
                value={reschedDate}
                onChange={(e) => {
                  setReschedDate(e.target.value);
                  setReschedTime('');
                }}
              />
            </div>
            <div className="space-y-2">
              <Label>Available Slots (IST)</Label>
              {reschedAvailQuery.isLoading ? (
                <Skeleton className="h-20 w-full" />
              ) : !reschedAvailQuery.data?.slots.length ? (
                <p className="text-xs text-ink-muted">
                  No open slots available for this date.
                </p>
              ) : (
                <div className="grid grid-cols-4 gap-2">
                  {reschedAvailQuery.data.slots.map((s) => (
                    <button
                      key={s.startTime}
                      type="button"
                      onClick={() => {setReschedTime(s.startTime); setStylist(s.availableWorkers.find(w=>w.id===reschedTarget?.workerId)?.id ?? s.availableWorkers[0]?.id ?? '');}}
                      className={cn(
                        'rounded-xl border py-2 text-xs font-semibold transition-colors',
                        reschedTime === s.startTime
                          ? 'border-champagne bg-champagne text-[#08090D]'
                          : 'border-line bg-canvas text-ink hover:border-champagne',
                      )}
                    >
                      {s.startTime}
                    </button>
                  ))}
                </div>
              )}
            </div>
            {reschedTime && <label className="block">Available stylist
              <select className="ml-2 rounded-xl bg-elevated p-2" value={stylist} onChange={e=>setStylist(e.target.value)}>
                {reschedAvailQuery.data?.slots.find(s=>s.startTime===reschedTime)?.availableWorkers.map(w=><option key={w.id} value={w.id}>{w.name}</option>)}
              </select>
            </label>}
            <div className="flex justify-end gap-2">
              <Button variant="outline" onClick={() => setReschedTarget(null)}>
                Close
              </Button>
              <Button
                disabled={!reschedTime || !stylist || reschedMutation.isPending}
                onClick={() => reschedMutation.mutate()}
              >
                Send proposal
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
