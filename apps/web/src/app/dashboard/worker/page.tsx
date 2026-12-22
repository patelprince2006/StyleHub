'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import {
  BookingDto,
  BookingStatus,
  DayOfWeek,
  DAYS_OF_WEEK_ORDER,
  UpdateProfileInput,
  updateProfileSchema,
  UpdateWorkerInput,
  updateWorkerSchema,
  UserRole,
} from '@stylehub/shared';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  Award,
  Bell,
  Building2,
  CalendarDays,
  CheckCircle2,
  Clock,
  LayoutDashboard,
  Loader2,
  MapPin,
  Phone,
  Settings,
  ShieldCheck,
  Star,
  Trash2,
  User as UserIcon,
  XCircle,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { StaffReport } from '@/components/dashboard/StaffReport';
import { BranchOperations } from '@/components/dashboard/BranchOperations';
import { PageTransition } from '@/components/animations/PageTransition';
import { NotificationsPanel } from '@/components/dashboard/NotificationsPanel';
import { StatsCard } from '@/components/dashboard/StatsCard';
import { DashboardShell, SidebarNavItem } from '@/components/layout/dashboard-shell';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { ImageUploadField } from '@/components/ui/image-upload-field';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Skeleton } from '@/components/ui/skeleton';
import { Textarea } from '@/components/ui/textarea';
import { FeedbackBanner } from '@/components/ui/toast-banner';
import { apiClient, ApiClientError } from '@/lib/api-client';
import { formatINR, getBookingStatusBadgeStyle, getVerificationBadgeStyle } from '@/lib/utils';
import { LiveQueue } from '@/components/dashboard/LiveQueue';
import { Portfolio } from '@/components/dashboard/Portfolio';
import { useAuth } from '@/providers/auth-provider';
import { useToast } from '@/providers/toast-provider';

interface ScheduleRowState {
  dayOfWeek: DayOfWeek;
  startTime: string;
  endTime: string;
  breakStart: string;
  breakEnd: string;
  isAvailable: boolean;
}

export default function WorkerDashboardPage() {
  const [activeTab, setActiveTab] = useState('overview');
  const [feedback, setFeedback] = useState<{
    type: 'success' | 'error';
    message: string;
  } | null>(null);
  const [schedules, setSchedules] = useState<ScheduleRowState[]>([]);
  const [leaveStart, setLeaveStart] = useState('');
  const [leaveEnd, setLeaveEnd] = useState('');
  const [leaveReason, setLeaveReason] = useState('');
  const { user, refreshUser } = useAuth();
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const workerQuery = useQuery({
    queryKey: ['worker-my-salon'],
    queryFn: async () => (await apiClient.workers.getMySalonForWorker()).data,
  });

  const bookingsQuery = useQuery({
    queryKey: ['worker-bookings'],
    queryFn: async () => (await apiClient.bookings.getMy({ limit: 50 })).data,
  });

  const notificationsUnreadQuery = useQuery({
    queryKey: ['notifications-unread'],
    queryFn: async () => (await apiClient.notifications.unreadCount()).data,
  });

  const workerForm = useForm<UpdateWorkerInput>({
    resolver: zodResolver(updateWorkerSchema),
  });

  const avatarForm = useForm<UpdateProfileInput>({
    resolver: zodResolver(updateProfileSchema),
  });

  useEffect(() => {
    if (workerQuery.data?.worker) {
      const w = workerQuery.data.worker;
      workerForm.reset({
        name: w.user?.name || '',
        phone: w.user?.phone || '',
        specialization: w.specialization,
        experience: w.experience,
        bio: w.bio || '',
      });
      setSchedules(
        DAYS_OF_WEEK_ORDER.map((day) => {
          const existing = w.schedules?.find((s) => s.dayOfWeek === day);
          return {
            dayOfWeek: day,
            startTime: existing?.startTime || '09:30',
            endTime: existing?.endTime || '20:00',
            breakStart: existing?.breakStart || '13:30',
            breakEnd: existing?.breakEnd || '14:15',
            isAvailable: existing ? existing.isAvailable : day !== DayOfWeek.SUNDAY,
          };
        }),
      );
    }
    if (user) {
      avatarForm.reset({
        profileImage: user.profileImage || '',
      });
    }
  }, [workerQuery.data, user, workerForm, avatarForm]);

  const updateWorkerMutation = useMutation({
    mutationFn: (payload: UpdateWorkerInput) =>
      apiClient.workers.update(workerQuery.data!.worker.id, payload),
    onSuccess: async () => {
      const msg = 'Stylist profile updated successfully.';
      setFeedback({ type: 'success', message: msg });
      toast({ variant: 'success', title: 'Profile Updated', message: msg });
      await queryClient.invalidateQueries({ queryKey: ['worker-my-salon'] });
      await refreshUser();
    },
    onError: (err) => {
      const msg = err instanceof ApiClientError ? err.message : 'Unable to update profile.';
      setFeedback({ type: 'error', message: msg });
      toast({ variant: 'error', title: 'Update Failed', message: msg });
    },
  });

  const updateAvatarMutation = useMutation({
    mutationFn: (payload: UpdateProfileInput) => apiClient.users.updateProfile(payload),
    onSuccess: async () => {
      const msg = 'Account photo updated successfully.';
      setFeedback({ type: 'success', message: msg });
      toast({ variant: 'success', title: 'Photo Saved', message: msg });
      await refreshUser();
    },
    onError: (err) => {
      const msg = err instanceof ApiClientError ? err.message : 'Unable to update photo.';
      setFeedback({ type: 'error', message: msg });
      toast({ variant: 'error', title: 'Upload Failed', message: msg });
    },
  });

  const bookingActionMutation = useMutation({
    mutationFn: async ({
      id,
      action,
      reason,
    }: {
      id: string;
      action: 'accept' | 'reject' | 'complete' | 'cancel';
      reason?: string;
    }) => {
      if (action === 'accept') return apiClient.bookings.accept(id);
      if (action === 'complete') return apiClient.bookings.complete(id);
      if (action === 'reject') {
        return apiClient.bookings.reject(id, {
          reason: reason || 'Stylist unavailable for requested slot',
        });
      }
      return apiClient.bookings.cancel(id, { reason });
    },
    onSuccess: async (res) => {
      toast({
        variant: 'success',
        title: 'Appointment Updated',
        message: res.message || 'Booking status updated.',
      });
      await queryClient.invalidateQueries({ queryKey: ['worker-bookings'] });
    },
    onError: (err) => {
      toast({
        variant: 'error',
        title: 'Action Failed',
        message: err instanceof ApiClientError ? err.message : 'Could not update booking.',
      });
    },
  });

  const saveScheduleMutation = useMutation({
    mutationFn: () =>
      apiClient.workers.updateSchedule(workerQuery.data!.worker.id, {
        schedules: schedules.map((row) => ({
          dayOfWeek: row.dayOfWeek,
          startTime: row.startTime,
          endTime: row.endTime,
          breakStart: row.breakStart || null,
          breakEnd: row.breakEnd || null,
          isAvailable: row.isAvailable,
        })),
      }),
    onSuccess: async () => {
      toast({
        variant: 'success',
        title: 'Schedule Saved',
        message: 'Weekly shift timings and breaks updated.',
      });
      await queryClient.invalidateQueries({ queryKey: ['worker-my-salon'] });
    },
    onError: (err) => {
      toast({
        variant: 'error',
        title: 'Save Failed',
        message: err instanceof ApiClientError ? err.message : 'Failed to update schedule.',
      });
    },
  });

  const addLeaveMutation = useMutation({
    mutationFn: () =>
      apiClient.workers.createLeave(workerQuery.data!.worker.id, {
        startDate: leaveStart,
        endDate: leaveEnd || leaveStart,
        reason: leaveReason || undefined,
      }),
    onSuccess: async () => {
      setLeaveStart('');
      setLeaveEnd('');
      setLeaveReason('');
      toast({
        variant: 'success',
        title: 'Leave requested',
        message: 'Your dates will be blocked once approved.',
      });
      await queryClient.invalidateQueries({ queryKey: ['worker-my-salon'] });
    },
    onError: (err) => {
      toast({
        variant: 'error',
        title: 'Failed to Add Leave',
        message: err instanceof ApiClientError ? err.message : 'Invalid leave range.',
      });
    },
  });

  const deleteLeaveMutation = useMutation({
    mutationFn: (leaveId: string) =>
      apiClient.workers.deleteLeave(workerQuery.data!.worker.id, leaveId),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ['worker-my-salon'] });
    },
  });

  const worker = workerQuery.data?.worker;
  const salon = workerQuery.data?.salon;
  const bookings: BookingDto[] = bookingsQuery.data || [];
  const pendingCount = bookings.filter((b) => b.status === BookingStatus.PENDING).length;

  const navItems: SidebarNavItem[] = [
    { id: 'overview', label: 'Overview', icon: <LayoutDashboard className="h-4 w-4" /> },
    {
      id: 'appointments',
      label: 'My Appointments',
      icon: <CalendarDays className="h-4 w-4" />,
      badge: pendingCount || undefined,
    },
    { id: 'queue', label: 'Live queue', icon: <Clock className="h-4 w-4" /> },
    { id: 'schedule', label: 'Schedule & Leave', icon: <Clock className="h-4 w-4" /> },
    { id: 'portfolio', label: 'Portfolio', icon: <UserIcon className="h-4 w-4" /> },
    { id: 'profile', label: 'Stylist Profile', icon: <UserIcon className="h-4 w-4" /> },
    { id: 'salon', label: 'Assigned Salon', icon: <Building2 className="h-4 w-4" /> },
    {
      id: 'notifications',
      label: 'Notifications',
      icon: <Bell className="h-4 w-4" />,
      badge: notificationsUnreadQuery.data?.unreadCount || undefined,
    },
    { id: 'settings', label: 'Account Settings', icon: <Settings className="h-4 w-4" /> },
  ];

  return (
    <DashboardShell
      allowedRoles={[UserRole.WORKER]}
      title="Stylist & Staff Portal"
      subtitle="Manage your appointments, weekly shifts, profile, and studio updates"
      navItems={navItems}
      activeTab={activeTab}
      onTabChange={(tab) => {
        setFeedback(null);
        setActiveTab(tab);
      }}
    >
      {workerQuery.isLoading ? (
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          <Skeleton className="h-36" />
          <Skeleton className="h-36" />
          <Skeleton className="h-36" />
        </div>
      ) : workerQuery.isError ? (
        <FeedbackBanner
          type="error"
          message="Could not load your assigned salon profile. Please contact your salon owner."
        />
      ) : (
        <PageTransition>
          {activeTab === 'overview' && (
            <div className="space-y-6">
              <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-4">
                <StatsCard
                  tone="gold"
                  label="Specialization"
                  value={worker?.specialization || 'Stylist'}
                  icon={<Award className="h-5 w-5 text-champagne" />}
                  sublabel={`${worker?.experience ?? 0} ${
                    worker?.experience === 1 ? 'year' : 'years'
                  } of professional experience`}
                />

                <StatsCard
                  label="Assigned Studio"
                  value={salon?.name || 'Unassigned'}
                  icon={<Building2 className="h-5 w-5 text-champagne" />}
                  sublabel={salon ? `${salon.city}, ${salon.state}` : '—'}
                />

                <StatsCard
                  label="Client Rating"
                  value={
                    worker?.reviewCount
                      ? `${(worker.averageRating ?? 0).toFixed(1)} / 5`
                      : 'No reviews'
                  }
                  icon={<Star className="h-5 w-5 text-champagne" />}
                  sublabel={`${worker?.reviewCount ?? 0} verified ratings`}
                />

                <StatsCard
                  label="My Appointments"
                  value={bookings.length}
                  icon={<ShieldCheck className="h-5 w-5 text-champagne" />}
                  sublabel={
                    <button
                      type="button"
                      onClick={() => setActiveTab('appointments')}
                      className="font-semibold text-accent-ink hover:underline"
                    >
                      {pendingCount} pending · Open queue &rarr;
                    </button>
                  }
                />
              </div>

              {salon && (
                <Card className="overflow-hidden">
                  {salon.coverImage && (
                    <div className="relative h-52 w-full overflow-hidden">
                      <img
                        src={salon.coverImage}
                        alt={salon.name}
                        className="h-full w-full object-cover"
                      />
                      <div className="absolute inset-0 bg-gradient-to-t from-surface via-transparent to-transparent" />
                    </div>
                  )}
                  <CardHeader>
                    <div className="flex flex-wrap items-center justify-between gap-4">
                      <div>
                        <CardTitle className="text-2xl">{salon.name}</CardTitle>
                        <CardDescription>{salon.category}</CardDescription>
                      </div>
                      <Button variant="outline" size="sm" onClick={() => setActiveTab('salon')}>
                        View Full Salon Hours
                      </Button>
                    </div>
                  </CardHeader>
                  <CardContent className="space-y-4 text-sm text-ink-muted">
                    <p>{salon.description}</p>
                    <div className="flex flex-wrap gap-6 border-t border-line pt-4 text-xs text-ink">
                      <span className="flex items-center gap-1.5">
                        <MapPin className="h-4 w-4 text-champagne" />
                        {salon.address}, {salon.city}, {salon.state} {salon.postalCode}
                      </span>
                      <span className="flex items-center gap-1.5">
                        <Phone className="h-4 w-4 text-champagne" />
                        {salon.phone}
                      </span>
                    </div>
                  </CardContent>
                </Card>
              )}
            </div>
          )}

          {activeTab === 'appointments' && (
            <Card>
              <CardHeader>
                <CardTitle>My Assigned Appointments</CardTitle>
                <CardDescription>
                  Accept, complete, or manage bookings assigned to you at {salon?.name}.
                </CardDescription>
              </CardHeader>
              <CardContent>
                {bookingsQuery.isLoading ? (
                  <Skeleton className="h-40 w-full" />
                ) : bookings.length === 0 ? (
                  <p className="py-8 text-center text-sm text-ink-muted">
                    No appointments assigned yet.
                  </p>
                ) : (
                  <div className="space-y-3">
                    {bookings.map((booking) => (
                      <div
                        key={booking.id}
                        className="flex flex-col justify-between gap-4 rounded-2xl border border-line bg-elevated p-4 sm:flex-row sm:items-center"
                      >
                        <div className="space-y-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="font-semibold text-ink">{booking.service?.name}</span>
                            <Badge className={getBookingStatusBadgeStyle(booking.status)}>
                              {booking.status}
                            </Badge>
                          </div>
                          <p className="text-xs text-ink-muted">
                            Customer: <span className="text-ink">{booking.customer?.name}</span> ·{' '}
                            {booking.customer?.phone || booking.customer?.email}
                          </p>
                          <p className="text-xs text-ink-muted">
                            {booking.bookingDate} · {booking.startTimeLocal} –{' '}
                            {booking.endTimeLocal} IST ·{' '}
                            <span className="font-semibold text-accent-ink">
                              {formatINR(booking.priceSnapshot)}
                            </span>
                          </p>
                        </div>
                        <div className="flex flex-wrap gap-2">
                          {booking.status === BookingStatus.PENDING && (
                            <>
                              <Button
                                size="sm"
                                disabled={bookingActionMutation.isPending}
                                onClick={() =>
                                  bookingActionMutation.mutate({
                                    id: booking.id,
                                    action: 'accept',
                                  })
                                }
                              >
                                <CheckCircle2 className="h-3.5 w-3.5" />
                                Accept
                              </Button>
                              <Button
                                size="sm"
                                variant="outline"
                                disabled={bookingActionMutation.isPending}
                                onClick={() =>
                                  bookingActionMutation.mutate({
                                    id: booking.id,
                                    action: 'reject',
                                    reason: 'Stylist unavailable for requested slot',
                                  })
                                }
                              >
                                <XCircle className="h-3.5 w-3.5" />
                                Decline
                              </Button>
                            </>
                          )}
                          {booking.status === BookingStatus.ACCEPTED && (
                            <>
                              <Button
                                size="sm"
                                disabled={bookingActionMutation.isPending}
                                onClick={() =>
                                  bookingActionMutation.mutate({
                                    id: booking.id,
                                    action: 'complete',
                                  })
                                }
                              >
                                <CheckCircle2 className="h-3.5 w-3.5" />
                                Mark Completed
                              </Button>
                              <Button
                                size="sm"
                                variant="outline"
                                disabled={bookingActionMutation.isPending}
                                onClick={() =>
                                  bookingActionMutation.mutate({
                                    id: booking.id,
                                    action: 'cancel',
                                    reason: 'Cancelled by assigned stylist',
                                  })
                                }
                              >
                                Cancel
                              </Button>
                            </>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          )}

          {activeTab === 'queue' && salon && <LiveQueue id={salon.id} />}
          {activeTab === 'schedule' && salon && <StaffReport id={salon.id} />}
          {activeTab === 'schedule' && worker && (
            <div className="space-y-6">
              <Card>
                <CardHeader>
                  <CardTitle>Weekly Availability &amp; Breaks</CardTitle>
                  <CardDescription>
                    Set your working shifts and break times (Asia/Kolkata IST).
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-3">
                  {schedules.map((row, idx) => (
                    <div
                      key={row.dayOfWeek}
                      className="grid items-center gap-3 rounded-xl border border-line bg-elevated p-3 sm:grid-cols-6"
                    >
                      <label className="flex items-center gap-2 text-xs font-medium capitalize text-ink">
                        <input
                          type="checkbox"
                          checked={row.isAvailable}
                          onChange={(e) =>
                            setSchedules((prev) =>
                              prev.map((item, i) =>
                                i === idx ? { ...item, isAvailable: e.target.checked } : item,
                              ),
                            )
                          }
                          className="h-4 w-4 accent-champagne"
                        />
                        {row.dayOfWeek.toLowerCase()}
                      </label>
                      <Input
                        type="time"
                        disabled={!row.isAvailable}
                        value={row.startTime}
                        onChange={(e) =>
                          setSchedules((prev) =>
                            prev.map((item, i) =>
                              i === idx ? { ...item, startTime: e.target.value } : item,
                            ),
                          )
                        }
                      />
                      <Input
                        type="time"
                        disabled={!row.isAvailable}
                        value={row.endTime}
                        onChange={(e) =>
                          setSchedules((prev) =>
                            prev.map((item, i) =>
                              i === idx ? { ...item, endTime: e.target.value } : item,
                            ),
                          )
                        }
                      />
                      <Input
                        type="time"
                        disabled={!row.isAvailable}
                        value={row.breakStart}
                        onChange={(e) =>
                          setSchedules((prev) =>
                            prev.map((item, i) =>
                              i === idx ? { ...item, breakStart: e.target.value } : item,
                            ),
                          )
                        }
                      />
                      <Input
                        type="time"
                        disabled={!row.isAvailable}
                        value={row.breakEnd}
                        onChange={(e) =>
                          setSchedules((prev) =>
                            prev.map((item, i) =>
                              i === idx ? { ...item, breakEnd: e.target.value } : item,
                            ),
                          )
                        }
                      />
                      <span className="text-right text-xs text-ink-muted">
                        {row.isAvailable ? 'Working + Break' : 'Off Day'}
                      </span>
                    </div>
                  ))}
                  <Button
                    onClick={() => saveScheduleMutation.mutate()}
                    disabled={saveScheduleMutation.isPending}
                  >
                    {saveScheduleMutation.isPending ? 'Saving...' : 'Save Weekly Schedule'}
                  </Button>
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle>Request time off</CardTitle>
                  <CardDescription>
                    Your branch reviews requests before dates are blocked.
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="grid gap-3 sm:grid-cols-4">
                    <Input
                      type="date"
                      value={leaveStart}
                      onChange={(e) => setLeaveStart(e.target.value)}
                    />
                    <Input
                      type="date"
                      value={leaveEnd}
                      onChange={(e) => setLeaveEnd(e.target.value)}
                    />
                    <Input
                      placeholder="Reason (optional)"
                      value={leaveReason}
                      onChange={(e) => setLeaveReason(e.target.value)}
                    />
                    <Button
                      disabled={!leaveStart || addLeaveMutation.isPending}
                      onClick={() => addLeaveMutation.mutate()}
                    >
                      Request leave
                    </Button>
                  </div>
                  {worker.leaves && worker.leaves.length > 0 && (
                    <div className="divide-y divide-line rounded-xl border border-line bg-elevated">
                      {worker.leaves.map((lv) => (
                        <div
                          key={lv.id}
                          className="flex items-center justify-between px-4 py-2.5 text-sm"
                        >
                          <div>
                            <span className="font-medium text-ink">
                              {lv.status} | {lv.startDate} &rarr; {lv.endDate}
                            </span>
                            {lv.reason && (
                              <span className="ml-2 text-xs text-ink-muted">({lv.reason})</span>
                            )}
                          </div>
                          <Button
                            size="sm"
                            variant="outline"
                            disabled={lv.status !== 'PENDING'}
                            aria-label="Withdraw pending request"
                            onClick={() => deleteLeaveMutation.mutate(lv.id)}
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </Button>
                        </div>
                      ))}
                    </div>
                  )}
                </CardContent>
              </Card>
            </div>
          )}

          {activeTab === 'notifications' && <NotificationsPanel />}

          {activeTab === 'portfolio' && worker && salon && (
            <Portfolio id={salon.id} worker={worker.id} />
          )}
          {activeTab === 'profile' && (
            <Card>
              <CardHeader>
                <CardTitle>Stylist Profile &amp; Credentials</CardTitle>
                <CardDescription>
                  Update your specialization, years of experience, and biography.
                </CardDescription>
              </CardHeader>
              <CardContent>
                {feedback && (
                  <FeedbackBanner
                    type={feedback.type}
                    message={feedback.message}
                    className="mb-5"
                  />
                )}
                <form
                  onSubmit={workerForm.handleSubmit((values) =>
                    updateWorkerMutation.mutate(values),
                  )}
                  className="space-y-5"
                >
                  <div className="grid gap-5 sm:grid-cols-2">
                    <div className="space-y-2">
                      <Label htmlFor="w-name">Full Name</Label>
                      <Input id="w-name" {...workerForm.register('name')} />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="w-phone">Phone Number</Label>
                      <Input id="w-phone" {...workerForm.register('phone')} />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="w-spec">Specialization</Label>
                      <Input id="w-spec" {...workerForm.register('specialization')} />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="w-exp">Years of Experience</Label>
                      <Input
                        id="w-exp"
                        type="number"
                        min={0}
                        max={60}
                        {...workerForm.register('experience', { valueAsNumber: true })}
                      />
                    </div>
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="w-bio">Professional Bio</Label>
                    <Textarea id="w-bio" {...workerForm.register('bio')} />
                  </div>
                  <Button type="submit" disabled={updateWorkerMutation.isPending}>
                    {updateWorkerMutation.isPending ? (
                      <>
                        <Loader2 className="h-4 w-4 animate-spin" />
                        Saving...
                      </>
                    ) : (
                      'Save Stylist Profile'
                    )}
                  </Button>
                </form>
              </CardContent>
            </Card>
          )}

          {activeTab === 'salon' && salon && <BranchOperations id={salon.id} />}
          {activeTab === 'salon' && salon && (
            <Card>
              <CardHeader>
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <CardTitle>{salon.name}</CardTitle>
                    <CardDescription>
                      Read-only information for your assigned studio
                    </CardDescription>
                  </div>
                  <Badge className={getVerificationBadgeStyle(salon.verificationStatus)}>
                    {salon.verificationStatus}
                  </Badge>
                </div>
              </CardHeader>
              <CardContent className="space-y-6 text-sm">
                <div className="grid gap-4 sm:grid-cols-2">
                  <div className="rounded-2xl border border-line bg-elevated p-4">
                    <p className="text-xs uppercase tracking-wider text-ink-muted">Address</p>
                    <p className="mt-1 font-medium text-ink">
                      {salon.address}, {salon.city}, {salon.state} {salon.postalCode}
                    </p>
                  </div>
                  <div className="rounded-2xl border border-line bg-elevated p-4">
                    <p className="text-xs uppercase tracking-wider text-ink-muted">Salon Contact</p>
                    <p className="mt-1 font-medium text-ink">
                      {salon.email} · {salon.phone}
                    </p>
                  </div>
                </div>

                <div>
                  <h4 className="mb-3 flex items-center gap-2 font-heading text-lg font-semibold text-ink">
                    <Clock className="h-4 w-4 text-champagne" />
                    Weekly Operating Hours
                  </h4>
                  <div className="divide-y divide-line rounded-2xl border border-line bg-elevated">
                    {DAYS_OF_WEEK_ORDER.map((day) => {
                      const row = salon.workingHours?.find((h) => h.dayOfWeek === day);
                      return (
                        <div
                          key={day}
                          className="flex items-center justify-between px-4 py-2.5 text-sm"
                        >
                          <span className="font-medium capitalize text-ink">
                            {day.toLowerCase()}
                          </span>
                          <span className="text-ink-muted">
                            {!row || row.isClosed
                              ? 'Closed'
                              : `${row.openingTime} – ${row.closingTime}`}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </CardContent>
            </Card>
          )}

          {activeTab === 'settings' && (
            <Card>
              <CardHeader>
                <CardTitle>Worker Account Settings</CardTitle>
                <CardDescription>
                  Update your avatar image or review your assigned account details.
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-6">
                {feedback && <FeedbackBanner type={feedback.type} message={feedback.message} />}
                <form
                  onSubmit={avatarForm.handleSubmit((v) => updateAvatarMutation.mutate(v))}
                  className="space-y-4"
                >
                  <ImageUploadField
                    label="Profile Photo"
                    value={avatarForm.watch('profileImage') || ''}
                    onChange={(url) => avatarForm.setValue('profileImage', url)}
                    folder="avatars"
                  />
                  <Button type="submit" disabled={updateAvatarMutation.isPending}>
                    Save Photo
                  </Button>
                </form>
                <div className="rounded-2xl border border-line bg-elevated p-4 text-sm">
                  <p className="font-medium text-ink">Worker Email: {user?.email}</p>
                  <p className="mt-1 text-xs text-ink-muted">
                    Your account was provisioned by {salon?.name}. Contact your salon owner to
                    modify salon assignments.
                  </p>
                </div>
              </CardContent>
            </Card>
          )}
        </PageTransition>
      )}
    </DashboardShell>
  );
}
