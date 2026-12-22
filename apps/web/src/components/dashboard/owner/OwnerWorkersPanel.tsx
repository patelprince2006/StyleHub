'use client';

import {
  DAYS_OF_WEEK_ORDER,
  DayOfWeek,
  getTodayIstDateString,
  ServiceDto,
  WorkerProfileDto,
  WorkerScheduleItemInput,
} from '@stylehub/shared';
import {
  CalendarOff,
  Clock,
  Edit2,
  Scissors,
  Star,
  Trash2,
  UserPlus,
  Users,
} from 'lucide-react';
import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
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
import { cn, formatLocalYyyyMmDd } from '@/lib/utils';
import { useToast } from '@/providers/toast-provider';

interface OwnerWorkersPanelProps {
  salonId: string;
  workers: WorkerProfileDto[];
  isLoading: boolean;
  onOpenAddWorker: () => void;
}

const buildDefaultSchedules = (worker?: WorkerProfileDto): WorkerScheduleItemInput[] =>
  DAYS_OF_WEEK_ORDER.map((day) => {
    const existing = worker?.schedules?.find((s) => s.dayOfWeek === day);
    return {
      dayOfWeek: day as DayOfWeek,
      startTime: existing?.startTime || '09:30',
      endTime: existing?.endTime || '20:00',
      breakStart: existing?.breakStart || '',
      breakEnd: existing?.breakEnd || '',
      isAvailable: existing ? existing.isAvailable : true,
    };
  });

export function OwnerWorkersPanel({
  salonId,
  workers,
  isLoading,
  onOpenAddWorker,
}: OwnerWorkersPanelProps) {
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const [editWorker, setEditWorker] = useState<WorkerProfileDto | null>(null);
  const [editName, setEditName] = useState('');
  const [editPhone, setEditPhone] = useState('');
  const [editSpec, setEditSpec] = useState('');
  const [editExp, setEditExp] = useState(0);
  const [editBio, setEditBio] = useState('');

  const [scheduleWorker, setScheduleWorker] = useState<WorkerProfileDto | null>(null);
  const [schedules, setSchedules] = useState<WorkerScheduleItemInput[]>([]);

  const [servicesWorker, setServicesWorker] = useState<WorkerProfileDto | null>(null);
  const [assignedServiceIds, setAssignedServiceIds] = useState<string[]>([]);

  const [leaveWorker, setLeaveWorker] = useState<WorkerProfileDto | null>(null);
  const [leaveStart, setLeaveStart] = useState(() => getTodayIstDateString());
  const [leaveEnd, setLeaveEnd] = useState(() => getTodayIstDateString());
  const [leaveReason, setLeaveReason] = useState('');

  const [apptsWorker, setApptsWorker] = useState<WorkerProfileDto | null>(null);

  const servicesQuery = useQuery({
    queryKey: ['owner-services', salonId],
    queryFn: async () =>
      (await apiClient.services.listBySalon(salonId, true)).data,
    enabled: Boolean(salonId),
  });

  const salonBookingsQuery = useQuery({
    queryKey: ['salon-bookings', salonId],
    queryFn: async () =>
      (await apiClient.bookings.getSalonBookings(salonId, { limit: 100 })).data,
    enabled: Boolean(salonId && apptsWorker),
  });

  const refreshWorkers = async () => {
    await queryClient.invalidateQueries({ queryKey: ['owner-workers'] });
    await queryClient.invalidateQueries({ queryKey: ['owner-services', salonId] });
  };

  const updateProfileMutation = useMutation({
    mutationFn: () =>
      apiClient.workers.update(editWorker!.id, {
        name: editName,
        phone: editPhone,
        specialization: editSpec,
        experience: Number(editExp),
        bio: editBio || null,
      }),
    onSuccess: async () => {
      setEditWorker(null);
      toast({
        variant: 'success',
        title: 'Stylist Profile Updated',
        message: 'Changes are visible on your salon page.',
      });
      await refreshWorkers();
    },
    onError: (err) => {
      toast({
        variant: 'error',
        title: 'Update Failed',
        message: err instanceof ApiClientError ? err.message : 'Check inputs.',
      });
    },
  });

  const saveScheduleMutation = useMutation({
    mutationFn: () =>
      apiClient.workers.updateSchedule(scheduleWorker!.id, { schedules }),
    onSuccess: async () => {
      setScheduleWorker(null);
      toast({
        variant: 'success',
        title: 'Worker Schedule Updated',
        message: 'Available time slots recalculated.',
      });
      await refreshWorkers();
    },
    onError: (err) => {
      toast({
        variant: 'error',
        title: 'Schedule Error',
        message: err instanceof ApiClientError ? err.message : 'Invalid times.',
      });
    },
  });

  const saveServicesMutation = useMutation({
    mutationFn: () =>
      apiClient.workers.assignServices(servicesWorker!.id, {
        serviceIds: assignedServiceIds,
      }),
    onSuccess: async () => {
      setServicesWorker(null);
      toast({
        variant: 'success',
        title: 'Assigned Services Updated',
        message: 'Stylist booking eligibility updated.',
      });
      await refreshWorkers();
    },
  });

  const addLeaveMutation = useMutation({
    mutationFn: () =>
      apiClient.workers.createLeave(leaveWorker!.id, {
        startDate: leaveStart,
        endDate: leaveEnd,
        reason: leaveReason || null,
      }),
    onSuccess: async () => {
      setLeaveReason('');
      toast({
        variant: 'success',
        title: 'Leave Marked',
        message: 'Leave dates blocked from customer booking.',
      });
      await refreshWorkers();
      setLeaveWorker(null);
    },
    onError: (err) => {
      toast({
        variant: 'error',
        title: 'Leave Error',
        message: err instanceof ApiClientError ? err.message : 'Invalid dates.',
      });
    },
  });

  const deleteLeaveMutation = useMutation({
    mutationFn: ({ wId, lId }: { wId: string; lId: string }) =>
      apiClient.workers.deleteLeave(wId, lId),
    onSuccess: async () => {
      toast({
        variant: 'info',
        title: 'Leave Removed',
        message: 'Stylist availability restored.',
      });
      await refreshWorkers();
      setLeaveWorker(null);
    },
  });

  const removeWorkerMutation = useMutation({
    mutationFn: (id: string) => apiClient.workers.remove(id),
    onSuccess: async () => {
      toast({
        variant: 'info',
        title: 'Worker Removed from Active Roster',
        message: 'Staff access deactivated.',
      });
      await refreshWorkers();
    },
  });

  const services: ServiceDto[] = servicesQuery.data ?? [];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="font-heading text-2xl font-semibold text-ink">
            Salon Staff &amp; Stylists
          </h2>
          <p className="text-sm text-ink-muted">
            Manage stylist profiles, assigned services, weekly schedules, leaves, and ratings.
          </p>
        </div>
        <Button onClick={onOpenAddWorker}>
          <UserPlus className="h-4 w-4" />
          Add Stylist / Worker
        </Button>
      </div>

      {isLoading ? (
        <Skeleton className="h-44 w-full" />
      ) : workers.length === 0 ? (
        <Card>
          <CardContent className="p-10 text-center">
            <Users className="mx-auto h-8 w-8 text-champagne" />
            <p className="mt-3 font-medium text-ink">No staff members added yet</p>
            <Button className="mt-4" onClick={onOpenAddWorker}>
              Add First Stylist
            </Button>
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-5 md:grid-cols-2">
          {workers.map((w) => (
            <Card key={w.id}>
              <CardContent className="space-y-4 p-5">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <div className="flex items-center gap-2">
                      <h3 className="font-heading text-lg font-semibold text-ink">
                        {w.user?.name}
                      </h3>
                      <Badge
                        className={
                          w.user?.isActive
                            ? 'border-emerald-500/30 bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                            : 'border-zinc-500/30 bg-zinc-500/15 text-zinc-600'
                        }
                      >
                        {w.user?.isActive ? 'Active' : 'Inactive'}
                      </Badge>
                    </div>
                    <p className="text-xs font-medium text-accent-ink">
                      {w.specialization} · {w.experience} yrs exp
                    </p>
                    <p className="text-xs text-ink-muted">
                      {w.user?.email} · {w.user?.phone}
                    </p>
                  </div>

                  <div className="flex items-center gap-1 rounded-xl border border-line bg-elevated px-2.5 py-1 text-xs font-semibold">
                    <Star className="h-3.5 w-3.5 fill-champagne text-champagne" />
                    <span>
                      {w.averageRating && w.averageRating > 0
                        ? w.averageRating.toFixed(1)
                        : 'New'}
                    </span>
                    <span className="text-ink-muted">({w.reviewCount ?? 0})</span>
                  </div>
                </div>

                <div className="flex flex-wrap gap-1.5 text-[11px]">
                  {(w.services ?? []).map((ws) => (
                    <Badge key={ws.serviceId} variant="outline" className="text-[10px]">
                      {ws.service?.name}
                    </Badge>
                  ))}
                  {(!w.services || w.services.length === 0) && (
                    <span className="text-xs text-amber-600 dark:text-amber-300">
                      No services assigned yet
                    </span>
                  )}
                </div>

                {w.leaves && w.leaves.length > 0 && (
                  <div className="rounded-xl border border-amber-500/30 bg-amber-500/10 px-3 py-2 text-xs text-amber-800 dark:text-amber-200">
                    Leave ({w.leaves[0].status}) {w.leaves[0].startDate} to {w.leaves[0].endDate}
                    {w.leaves[0].reason ? ` (${w.leaves[0].reason})` : ''}
                  </div>
                )}

                <div className="flex flex-wrap gap-2 border-t border-line pt-3">
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => {
                      setEditWorker(w);
                      setEditName(w.user?.name || '');
                      setEditPhone(w.user?.phone || '');
                      setEditSpec(w.specialization);
                      setEditExp(w.experience);
                      setEditBio(w.bio || '');
                    }}
                  >
                    <Edit2 className="h-3.5 w-3.5" />
                    Edit
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => {
                      setServicesWorker(w);
                      setAssignedServiceIds(w.services?.map((s) => s.serviceId) ?? []);
                    }}
                  >
                    <Scissors className="h-3.5 w-3.5" />
                    Services
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => {
                      setScheduleWorker(w);
                      setSchedules(buildDefaultSchedules(w));
                    }}
                  >
                    <Clock className="h-3.5 w-3.5" />
                    Schedule
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => setLeaveWorker(w)}
                  >
                    <CalendarOff className="h-3.5 w-3.5" />
                    Leave
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => setApptsWorker(w)}
                  >
                    Appointments
                  </Button>
                  <Button
                    size="sm"
                    variant="destructive"
                    onClick={() => removeWorkerMutation.mutate(w.id)}
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </Button>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {/* Edit Worker Profile Modal */}
      <Dialog open={Boolean(editWorker)} onOpenChange={(o) => !o && setEditWorker(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Edit Stylist Profile</DialogTitle>
          </DialogHeader>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              updateProfileMutation.mutate();
            }}
            className="space-y-4"
          >
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label>Name</Label>
                <Input value={editName} onChange={(e) => setEditName(e.target.value)} />
              </div>
              <div className="space-y-1.5">
                <Label>Phone</Label>
                <Input value={editPhone} onChange={(e) => setEditPhone(e.target.value)} />
              </div>
              <div className="space-y-1.5">
                <Label>Specialization</Label>
                <Input value={editSpec} onChange={(e) => setEditSpec(e.target.value)} />
              </div>
              <div className="space-y-1.5">
                <Label>Experience (Yrs)</Label>
                <Input
                  type="number"
                  min={0}
                  max={60}
                  value={editExp}
                  onChange={(e) => setEditExp(Number(e.target.value))}
                />
              </div>
            </div>
            <div className="space-y-1.5">
              <Label>Bio</Label>
              <Textarea value={editBio} onChange={(e) => setEditBio(e.target.value)} />
            </div>
            <Button type="submit" className="w-full" disabled={updateProfileMutation.isPending}>
              Save Profile
            </Button>
          </form>
        </DialogContent>
      </Dialog>

      {/* Assign Services Modal */}
      <Dialog
        open={Boolean(servicesWorker)}
        onOpenChange={(o) => !o && setServicesWorker(null)}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Assign Services to {servicesWorker?.user?.name}</DialogTitle>
            <DialogDescription>
              Select which treatments this stylist can perform.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-2">
            {services.map((srv) => {
              const checked = assignedServiceIds.includes(srv.id);
              return (
                <button
                  key={srv.id}
                  type="button"
                  onClick={() =>
                    setAssignedServiceIds((prev) =>
                      checked ? prev.filter((id) => id !== srv.id) : [...prev, srv.id],
                    )
                  }
                  className={cn(
                    'flex w-full items-center justify-between rounded-xl border px-3.5 py-2.5 text-sm',
                    checked
                      ? 'border-champagne bg-champagne/15 text-ink'
                      : 'border-line bg-canvas text-ink-muted',
                  )}
                >
                  <span>{srv.name}</span>
                  <span className="text-xs">{checked ? 'Assigned' : 'Unassigned'}</span>
                </button>
              );
            })}
          </div>
          <Button
            onClick={() => saveServicesMutation.mutate()}
            disabled={saveServicesMutation.isPending}
          >
            Save Service Assignments
          </Button>
        </DialogContent>
      </Dialog>

      {/* Weekly Schedule Modal */}
      <Dialog
        open={Boolean(scheduleWorker)}
        onOpenChange={(o) => !o && setScheduleWorker(null)}
      >
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>Weekly Schedule · {scheduleWorker?.user?.name}</DialogTitle>
            <DialogDescription>
              Configure working hours and break times (Asia/Kolkata).
            </DialogDescription>
          </DialogHeader>
          <div className="divide-y divide-line rounded-2xl border border-line bg-canvas">
            {schedules.map((row, idx) => (
              <div
                key={row.dayOfWeek}
                className="grid items-center gap-2 px-3 py-2.5 text-xs sm:grid-cols-12"
              >
                <span className="font-semibold capitalize text-ink sm:col-span-3">
                  {row.dayOfWeek.toLowerCase()}
                </span>
                <label className="flex items-center gap-1.5 sm:col-span-2">
                  <input
                    type="checkbox"
                    checked={row.isAvailable}
                    onChange={(e) => {
                      const next = [...schedules];
                      next[idx] = { ...next[idx], isAvailable: e.target.checked };
                      setSchedules(next);
                    }}
                  />
                  On Duty
                </label>
                <div className="flex items-center gap-1.5 sm:col-span-7">
                  <Input
                    type="time"
                    disabled={!row.isAvailable}
                    value={row.startTime}
                    onChange={(e) => {
                      const next = [...schedules];
                      next[idx] = { ...next[idx], startTime: e.target.value };
                      setSchedules(next);
                    }}
                    className="h-9 text-xs"
                  />
                  <span>–</span>
                  <Input
                    type="time"
                    disabled={!row.isAvailable}
                    value={row.endTime}
                    onChange={(e) => {
                      const next = [...schedules];
                      next[idx] = { ...next[idx], endTime: e.target.value };
                      setSchedules(next);
                    }}
                    className="h-9 text-xs"
                  />
                </div>
              </div>
            ))}
          </div>
          <Button
            onClick={() => saveScheduleMutation.mutate()}
            disabled={saveScheduleMutation.isPending}
          >
            Save Weekly Schedule
          </Button>
        </DialogContent>
      </Dialog>

      {/* Mark Leave Modal */}
      <Dialog open={Boolean(leaveWorker)} onOpenChange={(o) => !o && setLeaveWorker(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Manage Leave · {leaveWorker?.user?.name}</DialogTitle>
            <DialogDescription>
              Dates marked as leave automatically block new bookings for this stylist.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label>Start Date</Label>
                <Input
                  type="date"
                  value={leaveStart}
                  onChange={(e) => setLeaveStart(e.target.value)}
                />
              </div>
              <div className="space-y-1.5">
                <Label>End Date</Label>
                <Input
                  type="date"
                  value={leaveEnd}
                  onChange={(e) => setLeaveEnd(e.target.value)}
                />
              </div>
            </div>
            <div className="space-y-1.5">
              <Label>Reason (Optional)</Label>
              <Input
                value={leaveReason}
                onChange={(e) => setLeaveReason(e.target.value)}
                placeholder="Annual leave / training"
              />
            </div>
            <Button
              className="w-full"
              onClick={() => addLeaveMutation.mutate()}
              disabled={addLeaveMutation.isPending}
            >
              Mark Leave
            </Button>

            {(leaveWorker?.leaves ?? []).length > 0 && (
              <div className="space-y-2 border-t border-line pt-3">
                <Label>Leave records</Label>
                {leaveWorker!.leaves!.map((lv) => (
                  <div
                    key={lv.id}
                    className="flex items-center justify-between rounded-xl border border-line bg-canvas px-3 py-2 text-xs"
                  >
                    <span>
                      {lv.status} | {lv.startDate} to {lv.endDate}
                      {lv.reason ? ` · ${lv.reason}` : ''}
                    </span>
                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={() =>
                        deleteLeaveMutation.mutate({ wId: leaveWorker!.id, lId: lv.id })
                      }
                    >
                      Remove
                    </Button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </DialogContent>
      </Dialog>

      {/* Worker Appointments Modal */}
      <Dialog open={Boolean(apptsWorker)} onOpenChange={(o) => !o && setApptsWorker(null)}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>Appointments · {apptsWorker?.user?.name}</DialogTitle>
          </DialogHeader>
          <div className="max-h-80 space-y-2.5 overflow-y-auto">
            {(salonBookingsQuery.data ?? [])
              .filter((b) => b.workerId === apptsWorker?.id)
              .map((b) => (
                <div
                  key={b.id}
                  className="flex items-center justify-between rounded-xl border border-line bg-canvas p-3 text-xs"
                >
                  <div>
                    <p className="font-semibold text-ink">{b.serviceNameSnapshot}</p>
                    <p className="text-ink-muted">
                      {b.customer?.name} · {formatLocalYyyyMmDd(b.bookingDate)} ·{' '}
                      {b.startTimeLocal} IST
                    </p>
                  </div>
                  <Badge variant="outline">{b.status}</Badge>
                </div>
              ))}
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
