'use client';
import { Support } from '@/components/dashboard/Support';

import { zodResolver } from '@hookform/resolvers/zod';
import {
  CreateSalonInput,
  createSalonSchema,
  CreateWorkerInput,
  createWorkerSchema,
  DAYS_OF_WEEK_ORDER,
  DayOfWeek,
  SALON_CATEGORIES,
  UpdateProfileInput,
  updateProfileSchema,
  UserRole,
  VerificationStatus,
  WorkingHourInput,
} from '@stylehub/shared';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  AlertTriangle,
  Bell,
  Building2,
  CalendarDays,
  CalendarRange,
  CheckCircle2,
  Clock,
  IndianRupee,
  LayoutDashboard,
  Loader2,
  LocateFixed,
  Plus,
  Scissors,
  Settings,
  ShieldCheck,
  Users,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { PageTransition } from '@/components/animations/PageTransition';
import { NotificationsPanel } from '@/components/dashboard/NotificationsPanel';
import { Coupons } from '@/components/dashboard/Coupons';
import { Directory } from '@/components/dashboard/Directory';
import dynamic from 'next/dynamic';
import { Finance } from '@/components/dashboard/Finance';
import { Program } from '@/components/dashboard/Rewards';
import { StaffReport } from '@/components/dashboard/StaffReport';
import { BranchOperations } from '@/components/dashboard/BranchOperations';
import { OwnerAppointmentsPanel } from '@/components/dashboard/owner/OwnerAppointmentsPanel';
import { OwnerAvailabilityPanel } from '@/components/dashboard/owner/OwnerAvailabilityPanel';
import { OwnerCalendarPanel } from '@/components/dashboard/owner/OwnerCalendarPanel';
import { OwnerServicesPanel } from '@/components/dashboard/owner/OwnerServicesPanel';
import { OwnerWorkersPanel } from '@/components/dashboard/owner/OwnerWorkersPanel';
import { StatsCard } from '@/components/dashboard/StatsCard';
import { DashboardShell, SidebarNavItem } from '@/components/layout/dashboard-shell';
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
import { ImageUploadField } from '@/components/ui/image-upload-field';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Skeleton } from '@/components/ui/skeleton';
import { Textarea } from '@/components/ui/textarea';
import { FeedbackBanner } from '@/components/ui/toast-banner';
import { apiClient, ApiClientError } from '@/lib/api-client';
import { cn, formatINR, getVerificationBadgeStyle } from '@/lib/utils';
import { LiveQueue } from '@/components/dashboard/LiveQueue';
import { Memberships } from '@/components/dashboard/Memberships';
import { useAuth } from '@/providers/auth-provider';
import { useToast } from '@/providers/toast-provider';

const DEFAULT_WORKING_HOURS: WorkingHourInput[] = DAYS_OF_WEEK_ORDER.map((day) => ({
  dayOfWeek: day,
  openingTime: '09:30',
  closingTime: '20:00',
  isClosed: day === DayOfWeek.SUNDAY,
}));

const Analytics = dynamic(() => import('@/components/dashboard/Analytics'), {
  ssr: false,
  loading: () => <Skeleton className="h-64" />,
});
export default function OwnerDashboardPage() {
  const { user } = useAuth();
  const [selection, select] = useState<string>('');
  return (
    <BranchStudio
      key={JSON.stringify([user?.id, selection])}
      selection={selection}
      select={select}
    />
  );
}

function BranchStudio({ selection, select }: { selection: string; select: (id: string) => void }) {
  const [activeTab, setActiveTab] = useState(selection === 'new' ? 'salon' : 'overview');
  const [feedback, setFeedback] = useState<{
    type: 'success' | 'error';
    message: string;
  } | null>(null);
  const [workerDialogOpen, setWorkerDialogOpen] = useState(false);
  const [workerFeedback, setWorkerFeedback] = useState<string | null>(null);
  const [locatingGps, setLocatingGps] = useState(false);
  const { user, refreshUser } = useAuth();
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const salonsQuery = useQuery({
    queryKey: ['owner-salons', user?.id],
    enabled: user?.role === UserRole.SALON_OWNER,
    queryFn: async () => (await apiClient.salons.branches()).data,
  });
  const branches = salonsQuery.data ?? [];
  const creating = selection === 'new';

  const branchId = creating ? undefined : selection || branches[0]?.id;
  const profile = useQuery({
    queryKey: ['owner-salons', user?.id, branchId],
    enabled: Boolean(branchId),
    queryFn: async () => {
      const salon = (await apiClient.salons.getMySalons(1, 1, branchId)).data[0];
      if (!salon || salon.id !== branchId) throw new Error('Branch list changed');
      return salon;
    },
  });

  const primarySalon = branchId ? profile.data : undefined;

  const workersQuery = useQuery({
    queryKey: ['owner-workers', primarySalon?.id],
    queryFn: async () =>
      (await apiClient.workers.getMySalonForOwner({ salonId: primarySalon?.id })).data,
    enabled: Boolean(primarySalon),
  });

  const overviewQuery = useQuery({
    queryKey: ['owner-overview', primarySalon?.id],
    queryFn: async () => (await apiClient.bookings.getSalonOverview(primarySalon!.id)).data,
    enabled: Boolean(primarySalon?.id),
  });

  const notificationsUnreadQuery = useQuery({
    queryKey: ['notifications-unread'],
    queryFn: async () => (await apiClient.notifications.unreadCount()).data,
  });

  const salonForm = useForm<CreateSalonInput>({
    resolver: zodResolver(createSalonSchema),
    defaultValues: {
      name: '',
      email: '',
      phone: '',
      description: '',
      category: SALON_CATEGORIES[0],
      address: '',
      city: '',
      state: '',
      postalCode: '',
      logo: '',
      coverImage: '',
      workingHours: DEFAULT_WORKING_HOURS,
    },
  });

  const workerForm = useForm<CreateWorkerInput>({
    resolver: zodResolver(createWorkerSchema),
    defaultValues: {
      salonId: '',
      name: '',
      email: '',
      phone: '',
      password: '',
      specialization: '',
      experience: 2,
      bio: '',
    },
  });

  const ownerProfileForm = useForm<UpdateProfileInput>({
    resolver: zodResolver(updateProfileSchema),
  });

  useEffect(() => {
    if (primarySalon) {
      const sortedHours = DAYS_OF_WEEK_ORDER.map((day) => {
        const found = primarySalon.workingHours?.find((w) => w.dayOfWeek === day);
        return (
          found || {
            dayOfWeek: day,
            openingTime: '09:30',
            closingTime: '20:00',
            isClosed: day === DayOfWeek.SUNDAY,
          }
        );
      });

      const hasValidCoords =
        primarySalon.latitude !== null &&
        primarySalon.latitude !== undefined &&
        primarySalon.longitude !== null &&
        primarySalon.longitude !== undefined &&
        !(primarySalon.latitude === 0 && primarySalon.longitude === 0);

      salonForm.reset({
        name: primarySalon.name,
        email: primarySalon.email,
        phone: primarySalon.phone,
        description: primarySalon.description,
        category: primarySalon.category,
        address: primarySalon.address,
        city: primarySalon.city,
        state: primarySalon.state,
        postalCode: primarySalon.postalCode,
        latitude: hasValidCoords ? primarySalon.latitude! : null,
        longitude: hasValidCoords ? primarySalon.longitude! : null,
        logo: primarySalon.logo || '',
        coverImage: primarySalon.coverImage || '',
        workingHours: sortedHours,
      });

      workerForm.setValue('salonId', primarySalon.id);
    } else if (user) {
      salonForm.setValue('email', user.email);
      salonForm.setValue('phone', user.phone || '');
    }
  }, [primarySalon, user, salonForm, workerForm]);

  useEffect(() => {
    if (user) {
      ownerProfileForm.reset({
        name: user.name,
        phone: user.phone || '',
        profileImage: user.profileImage || '',
      });
    }
  }, [user, ownerProfileForm]);

  const saveSalonMutation = useMutation({
    mutationFn: (values: CreateSalonInput) => {
      if (primarySalon) {
        return apiClient.salons.update(primarySalon.id, values);
      }
      return apiClient.salons.create(values);
    },
    onSuccess: async (res) => {
      const msg =
        res.message ||
        (primarySalon
          ? 'Salon profile and opening hours updated.'
          : 'Salon registered and is now live for customers to discover and book.');
      setFeedback({ type: 'success', message: msg });
      toast({ variant: 'success', title: 'Salon Saved', message: msg });
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['owner-salons'] }),
        queryClient.invalidateQueries({ queryKey: ['salons-discover'] }),
        queryClient.invalidateQueries({ queryKey: ['salons-nearby'] }),
      ]);
      if (!primarySalon) select(res.data.id);
    },
    onError: (err) => {
      const msg = err instanceof ApiClientError ? err.message : 'Could not save salon details.';
      setFeedback({ type: 'error', message: msg });
      toast({ variant: 'error', title: 'Save Failed', message: msg });
    },
  });

  const handleDetectSalonGps = () => {
    if (typeof window === 'undefined' || !navigator.geolocation) {
      toast({
        variant: 'error',
        title: 'GPS Unavailable',
        message: 'Your browser does not support geolocation. Enter coordinates manually.',
      });
      return;
    }
    setLocatingGps(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setLocatingGps(false);
        const lat = Number(pos.coords.latitude.toFixed(6));
        const lng = Number(pos.coords.longitude.toFixed(6));
        salonForm.setValue('latitude', lat, { shouldDirty: true, shouldValidate: true });
        salonForm.setValue('longitude', lng, { shouldDirty: true, shouldValidate: true });
        toast({
          variant: 'success',
          title: 'GPS Coordinates Detected',
          message: `Pinned salon location at ${lat}, ${lng}. Save changes to publish.`,
        });
      },
      (err) => {
        setLocatingGps(false);
        const message =
          err.code === err.PERMISSION_DENIED
            ? 'Location permission denied. Allow GPS in browser settings or enter coordinates manually.'
            : err.code === err.TIMEOUT
              ? 'GPS lookup timed out. Please try again outdoors or enter coordinates manually.'
              : 'Could not determine your GPS position. Enter coordinates manually.';
        toast({
          variant: 'info',
          title: 'GPS Detection Failed',
          message,
        });
      },
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 60000 },
    );
  };

  const createWorkerMutation = useMutation({
    mutationFn: (values: CreateWorkerInput) => apiClient.workers.create(values),
    onSuccess: async () => {
      setWorkerDialogOpen(false);
      setWorkerFeedback(null);
      const msg = 'Staff member created and assigned to your salon.';
      setFeedback({ type: 'success', message: msg });
      toast({ variant: 'success', title: 'Staff Added', message: msg });
      workerForm.reset({
        salonId: primarySalon?.id || '',
        name: '',
        email: '',
        phone: '',
        password: '',
        specialization: '',
        experience: 2,
        bio: '',
      });
      await queryClient.invalidateQueries({ queryKey: ['owner-workers'] });
      await queryClient.invalidateQueries({ queryKey: ['owner-salons'] });
    },
    onError: (err) => {
      setWorkerFeedback(
        err instanceof ApiClientError ? err.message : 'Could not create worker account.',
      );
    },
  });

  const updateOwnerProfileMutation = useMutation({
    mutationFn: (values: UpdateProfileInput) => apiClient.users.updateProfile(values),
    onSuccess: async () => {
      const msg = 'Owner account settings saved.';
      setFeedback({ type: 'success', message: msg });
      toast({ variant: 'success', title: 'Settings Saved', message: msg });
      await refreshUser();
    },
    onError: (err) => {
      const msg = err instanceof ApiClientError ? err.message : 'Failed to save owner settings.';
      setFeedback({ type: 'error', message: msg });
      toast({ variant: 'error', title: 'Save Failed', message: msg });
    },
  });

  const navItems: SidebarNavItem[] = [
    { id: 'overview', label: 'Overview', icon: <LayoutDashboard className="h-4 w-4" /> },
    {
      id: 'appointments',
      label: 'Appointments',
      icon: <CalendarDays className="h-4 w-4" />,
      badge: overviewQuery.data?.pendingCount || undefined,
    },
    { id: 'calendar', label: 'Calendar', icon: <CalendarRange className="h-4 w-4" /> },
    {
      id: 'workers',
      label: 'Workers',
      icon: <Users className="h-4 w-4" />,
      badge: workersQuery.data?.length ?? primarySalon?._count?.workers ?? 0,
    },
    ...(primarySalon
      ? [
          { id: 'support', label: 'Support', icon: <ShieldCheck className="h-4 w-4" /> },
          { id: 'analytics', label: 'Analytics', icon: <LayoutDashboard className="h-4 w-4" /> },
          { id: 'finance', label: 'Finance', icon: <Building2 className="h-4 w-4" /> },
          { id: 'directory', label: 'Customers', icon: <Users className="h-4 w-4" /> },
          { id: 'coupons', label: 'Coupons', icon: <ShieldCheck className="h-4 w-4" /> },
          { id: 'memberships', label: 'Memberships', icon: <ShieldCheck className="h-4 w-4" /> },
          { id: 'rewards', label: 'Rewards', icon: <ShieldCheck className="h-4 w-4" /> },
          { id: 'queue', label: 'Live queue', icon: <Clock className="h-4 w-4" /> },
          { id: 'attendance', label: 'Attendance', icon: <Clock className="h-4 w-4" /> },
          { id: 'operations', label: 'Branch operations', icon: <Building2 className="h-4 w-4" /> },
        ]
      : []),
    { id: 'services', label: 'Services', icon: <Scissors className="h-4 w-4" /> },
    { id: 'availability', label: 'Availability', icon: <Clock className="h-4 w-4" /> },
    {
      id: 'salon',
      label: primarySalon ? 'Salon Profile' : 'Register Salon',
      icon: <Building2 className="h-4 w-4" />,
    },
    {
      id: 'notifications',
      label: 'Notifications',
      icon: <Bell className="h-4 w-4" />,
      badge: notificationsUnreadQuery.data?.unreadCount || undefined,
    },
    { id: 'settings', label: 'Settings', icon: <Settings className="h-4 w-4" /> },
  ];

  const workingHoursWatch = salonForm.watch('workingHours');

  return (
    <DashboardShell
      allowedRoles={[UserRole.SALON_OWNER]}
      title="Salon Owner Studio"
      subtitle="Manage your salon profile, weekly business hours, verification status, and stylist roster"
      navItems={navItems}
      activeTab={activeTab}
      onTabChange={(tab) => {
        setFeedback(null);
        setActiveTab(tab);
      }}
    >
      {salonsQuery.isError || profile.isError ? (
        <div role="alert">
          Could not load branch details.{' '}
          <Button onClick={() => window.location.reload()}>Reload</Button>
        </div>
      ) : salonsQuery.isPending || profile.isLoading ? (
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          <Skeleton className="h-32" />
          <Skeleton className="h-32" />
          <Skeleton className="h-32" />
          <Skeleton className="h-32" />
        </div>
      ) : (
        <PageTransition>
          {branches.length > 0 && (
            <Card className="mb-6">
              <CardContent className="space-y-4 pt-6">
                <div className="flex flex-wrap items-center gap-3">
                  <label htmlFor="branch">{branches.length} locations</label>
                  <select
                    id="branch"
                    className="min-w-0 max-w-full rounded-xl bg-surface p-3 text-champagne"
                    disabled={saveSalonMutation.isPending || locatingGps}
                    value={branchId ?? 'new'}
                    onChange={(event) => select(event.target.value)}
                  >
                    {branches.map((b) => (
                      <option key={b.id} value={b.id}>
                        {b.name} &middot; {b.address}, {b.city}
                      </option>
                    ))}
                    <option value="new">+ Register another branch</option>
                  </select>
                </div>
                <details>
                  <summary className="cursor-pointer text-champagne">
                    Compare branches &middot; &#8377;
                    {branches.reduce((sum, b) => sum + b.completedValue, 0).toLocaleString('en-IN')}{' '}
                    in completed appointments
                  </summary>
                  <div className="overflow-x-auto">
                    <table className="w-full whitespace-nowrap text-left text-sm [&_td]:p-3 [&_th]:p-3">
                      <caption className="py-3 text-ink-muted">
                        Lifetime values include completed services and confirmed product orders.
                        Payments are unverified. Stock is in units.
                      </caption>
                      <thead>
                        <tr>
                          {[
                            'Branch',
                            'Bookings',
                            'Completed value',
                            'Product orders',
                            'Staff',
                            'Services',
                            'Stock',
                            'Rating',
                          ].map((h) => (
                            <th key={h}>{h}</th>
                          ))}
                        </tr>
                      </thead>
                      <tbody>
                        {branches.map((b) => (
                          <tr key={b.id}>
                            <th>
                              {b.name} &middot; {b.address}
                            </th>
                            <td>{b._count.bookings}</td>
                            <td>&#8377;{b.completedValue.toLocaleString('en-IN')}</td>
                            <td>INR {b.orderValue.toLocaleString('en-IN')}</td>
                            <td>{b._count.workers}</td>
                            <td>{b._count.services}</td>
                            <td>{b.stock}</td>
                            <td>{b.averageRating || 'Unrated'}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </details>
              </CardContent>
            </Card>
          )}
          {activeTab === 'overview' && (
            <div className="space-y-7">
              {!primarySalon ? (
                <div className="flex flex-col items-start justify-between gap-5 rounded-3xl border border-champagne/40 bg-gradient-to-r from-champagne/10 via-elevated to-surface p-6 sm:flex-row sm:items-center sm:p-8">
                  <div className="space-y-2">
                    <Badge variant="bronze">Action Required</Badge>
                    <h2 className="font-heading text-2xl font-semibold text-ink">
                      Complete Your Salon Registration
                    </h2>
                    <p className="max-w-xl text-sm text-ink-muted">
                      Submit your salon profile, imagery, location, and weekly operating hours for
                      administrator verification.
                    </p>
                  </div>
                  <Button onClick={() => setActiveTab('salon')}>
                    <Plus className="h-4 w-4" />
                    Register Salon Now
                  </Button>
                </div>
              ) : (
                <div
                  className={cn(
                    'flex flex-col items-start justify-between gap-5 rounded-3xl border p-6 sm:flex-row sm:items-center sm:p-8',
                    primarySalon.verificationStatus === VerificationStatus.REJECTED
                      ? 'border-rose-500/35 bg-rose-500/10'
                      : primarySalon.verificationStatus === VerificationStatus.APPROVED
                        ? 'border-emerald-500/35 bg-emerald-500/10'
                        : 'border-amber-500/35 bg-amber-500/10',
                  )}
                >
                  <div className="space-y-2">
                    <div className="flex items-center gap-2.5">
                      <Badge className={getVerificationBadgeStyle(primarySalon.verificationStatus)}>
                        {primarySalon.verificationStatus}
                      </Badge>
                      <span className="text-xs font-medium text-ink-muted">
                        {primarySalon.name}
                      </span>
                    </div>
                    <h2 className="font-heading text-2xl font-semibold text-ink">
                      {primarySalon.verificationStatus === VerificationStatus.APPROVED
                        ? 'Your Salon Is Verified & Live for Bookings'
                        : primarySalon.verificationStatus === VerificationStatus.PENDING
                          ? 'Verification Review In Progress'
                          : primarySalon.verificationStatus === VerificationStatus.REJECTED
                            ? 'Verification Requires Updates'
                            : 'Salon Account Suspended'}
                    </h2>
                    {primarySalon.rejectionReason && (
                      <p className="flex items-start gap-2 text-sm text-rose-700 dark:text-rose-200">
                        <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-rose-500 dark:text-rose-400" />
                        <span>
                          <strong>Admin Feedback:</strong> {primarySalon.rejectionReason}
                        </span>
                      </p>
                    )}
                  </div>
                  <Button variant="outline" onClick={() => setActiveTab('salon')}>
                    Manage Studio Details
                  </Button>
                </div>
              )}

              {/* Summary Cards */}
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
                <StatsCard
                  tone="gold"
                  label="Today's Bookings"
                  value={overviewQuery.data?.todayCount ?? 0}
                  icon={<CalendarDays className="h-5 w-5 text-champagne" />}
                  sublabel={
                    <button
                      type="button"
                      onClick={() => setActiveTab('appointments')}
                      className="font-semibold text-accent-ink hover:underline"
                    >
                      View queue &rarr;
                    </button>
                  }
                />

                <StatsCard
                  label="Pending Requests"
                  value={overviewQuery.data?.pendingCount ?? 0}
                  icon={<Clock className="h-5 w-5 text-champagne" />}
                  sublabel="Awaiting salon response"
                />

                <StatsCard
                  label="Accepted Bookings"
                  value={overviewQuery.data?.acceptedCount ?? 0}
                  icon={<CheckCircle2 className="h-5 w-5 text-champagne" />}
                  sublabel="Upcoming confirmed visits"
                />

                <StatsCard
                  label="Completed"
                  value={overviewQuery.data?.completedCount ?? 0}
                  icon={<ShieldCheck className="h-5 w-5 text-champagne" />}
                  sublabel="Fulfilled appointments"
                />

                <StatsCard
                  label="Cancelled / Rejected"
                  value={overviewQuery.data?.cancelledCount ?? 0}
                  icon={<AlertTriangle className="h-5 w-5 text-champagne" />}
                  sublabel="Historical cancellations"
                />

                <StatsCard
                  tone="gold"
                  label="Daily Earnings"
                  value={formatINR(overviewQuery.data?.dailyEarnings ?? 0)}
                  icon={<IndianRupee className="h-5 w-5 text-champagne" />}
                  sublabel="Today's accepted/completed"
                />
              </div>

              {/* Weekly Booking Overview (Real DB Data) */}
              {primarySalon && overviewQuery.data?.weeklyOverview && (
                <Card>
                  <CardHeader className="flex flex-row flex-wrap items-center justify-between gap-4">
                    <div>
                      <CardTitle>Weekly Booking Overview</CardTitle>
                      <CardDescription>
                        7-day appointment volume and completed revenue for {primarySalon.name}
                      </CardDescription>
                    </div>
                    <div className="flex gap-2">
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => setActiveTab('availability')}
                      >
                        Open/Close Controls
                      </Button>
                      <Button size="sm" onClick={() => setActiveTab('calendar')}>
                        Open Calendar
                      </Button>
                    </div>
                  </CardHeader>
                  <CardContent>
                    <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-7">
                      {overviewQuery.data.weeklyOverview.map((day) => (
                        <div
                          key={day.date}
                          className="rounded-xl border border-line bg-elevated p-3.5 text-xs"
                        >
                          <p className="font-semibold text-ink">{day.label}</p>
                          <p className="mt-1 text-2xl font-bold text-accent-ink">{day.total}</p>
                          <p className="text-ink-muted">
                            {day.total === 1 ? 'booking' : 'bookings'}
                          </p>
                          <div className="mt-2 border-t border-line pt-2 text-[11px] text-ink-muted">
                            <span className="block">Completed: {day.completed}</span>
                            <span className="block font-semibold text-ink">
                              {formatINR(day.revenue)}
                            </span>
                          </div>
                        </div>
                      ))}
                    </div>
                  </CardContent>
                </Card>
              )}

              {/* Weekly Hours Quick Summary Table */}
              {primarySalon?.workingHours && (
                <Card>
                  <CardHeader>
                    <CardTitle>Active Weekly Schedule</CardTitle>
                    <CardDescription>
                      Overview of operating hours for {primarySalon.name}
                    </CardDescription>
                  </CardHeader>
                  <CardContent>
                    <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-4">
                      {DAYS_OF_WEEK_ORDER.map((day) => {
                        const row = primarySalon.workingHours?.find((h) => h.dayOfWeek === day);
                        return (
                          <div
                            key={day}
                            className="flex items-center justify-between rounded-xl border border-line bg-elevated px-3.5 py-2.5 text-xs"
                          >
                            <span className="font-medium capitalize text-ink">
                              {day.toLowerCase()}
                            </span>
                            <span
                              className={
                                !row || row.isClosed
                                  ? 'text-rose-600 dark:text-rose-300'
                                  : 'text-accent-ink'
                              }
                            >
                              {!row || row.isClosed
                                ? 'Closed'
                                : `${row.openingTime} – ${row.closingTime}`}
                            </span>
                          </div>
                        );
                      })}
                    </div>
                  </CardContent>
                </Card>
              )}
            </div>
          )}

          {activeTab === 'appointments' &&
            (primarySalon ? (
              <OwnerAppointmentsPanel salonId={primarySalon.id} />
            ) : (
              <Card>
                <CardContent className="p-10 text-center">
                  <p className="font-medium text-ink">
                    Register your salon first to receive and manage appointments.
                  </p>
                  <Button variant="outline" className="mt-4" onClick={() => setActiveTab('salon')}>
                    Go to Salon Registration
                  </Button>
                </CardContent>
              </Card>
            ))}

          {activeTab === 'calendar' &&
            (primarySalon ? (
              <OwnerCalendarPanel salonId={primarySalon.id} />
            ) : (
              <Card>
                <CardContent className="p-10 text-center text-sm text-ink-muted">
                  Register your salon first to view the booking calendar.
                </CardContent>
              </Card>
            ))}

          {activeTab === 'support' && primarySalon && <Support id={primarySalon.id} />}
          {activeTab === 'analytics' && primarySalon && <Analytics id={primarySalon.id} />}
          {activeTab === 'finance' && primarySalon && (
            <Finance id={primarySalon.id} name={primarySalon.name} />
          )}
          {activeTab === 'directory' && primarySalon && <Directory id={primarySalon.id} />}
          {activeTab === 'coupons' && primarySalon && <Coupons id={primarySalon.id} />}
          {activeTab === 'memberships' && primarySalon && <Memberships id={primarySalon.id} />}
          {activeTab === 'rewards' && primarySalon && <Program id={primarySalon.id} />}
          {activeTab === 'queue' && primarySalon && <LiveQueue id={primarySalon.id} />}
          {activeTab === 'attendance' && primarySalon && <StaffReport id={primarySalon.id} />}
          {activeTab === 'operations' && primarySalon && <BranchOperations id={primarySalon.id} />}
          {activeTab === 'services' &&
            (primarySalon ? (
              <OwnerServicesPanel salonId={primarySalon.id} workers={workersQuery.data || []} />
            ) : (
              <Card>
                <CardContent className="p-10 text-center text-sm text-ink-muted">
                  Register your salon first to publish services and pricing.
                </CardContent>
              </Card>
            ))}

          {activeTab === 'availability' &&
            (primarySalon ? (
              <OwnerAvailabilityPanel salon={primarySalon} />
            ) : (
              <Card>
                <CardContent className="p-10 text-center text-sm text-ink-muted">
                  Register your salon first to manage open/close status and holidays.
                </CardContent>
              </Card>
            ))}

          {activeTab === 'notifications' && <NotificationsPanel />}

          {activeTab === 'salon' && (
            <Card>
              <CardHeader>
                <CardTitle>
                  {primarySalon
                    ? 'Salon Profile, Branding & Business Hours'
                    : 'Register Your Salon'}
                </CardTitle>
                <CardDescription>
                  Complete all required studio details. Newly registered salons are published
                  immediately so customers can find and book them right away.
                </CardDescription>
              </CardHeader>
              <CardContent>
                {feedback && (
                  <FeedbackBanner
                    type={feedback.type}
                    message={feedback.message}
                    className="mb-6"
                  />
                )}

                <form
                  onSubmit={salonForm.handleSubmit((values) => saveSalonMutation.mutate(values))}
                  className="space-y-8"
                >
                  <div className="grid gap-5 sm:grid-cols-2">
                    <div className="space-y-2">
                      <Label htmlFor="s-name">Salon Name *</Label>
                      <Input
                        id="s-name"
                        placeholder="Aura Hair & Grooming Studio"
                        {...salonForm.register('name')}
                      />
                      {salonForm.formState.errors.name && (
                        <p className="text-xs text-rose-400">
                          {salonForm.formState.errors.name.message}
                        </p>
                      )}
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="s-category">Salon Category *</Label>
                      <select
                        id="s-category"
                        className="flex h-11 w-full rounded-xl border border-line bg-surface px-3.5 text-sm text-ink focus:border-champagne focus:outline-none"
                        {...salonForm.register('category')}
                      >
                        {SALON_CATEGORIES.map((cat) => (
                          <option key={cat} value={cat}>
                            {cat}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="s-email">Salon Contact Email *</Label>
                      <Input
                        id="s-email"
                        type="email"
                        placeholder="hello@aurastudio.in"
                        {...salonForm.register('email')}
                      />
                      {salonForm.formState.errors.email && (
                        <p className="text-xs text-rose-400">
                          {salonForm.formState.errors.email.message}
                        </p>
                      )}
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="s-phone">Salon Phone Number *</Label>
                      <Input
                        id="s-phone"
                        type="tel"
                        placeholder="+91 98200 12345"
                        {...salonForm.register('phone')}
                      />
                      {salonForm.formState.errors.phone && (
                        <p className="text-xs text-rose-400">
                          {salonForm.formState.errors.phone.message}
                        </p>
                      )}
                    </div>

                    <div className="space-y-2 sm:col-span-2">
                      <Label htmlFor="s-desc">Salon Description *</Label>
                      <Textarea
                        id="s-desc"
                        placeholder="Describe your salon ambiance, specialties, and client experience..."
                        {...salonForm.register('description')}
                      />
                      {salonForm.formState.errors.description && (
                        <p className="text-xs text-rose-400">
                          {salonForm.formState.errors.description.message}
                        </p>
                      )}
                    </div>
                  </div>

                  {/* Images */}
                  <div className="space-y-5 border-t border-line pt-6">
                    <h4 className="font-heading text-lg font-semibold text-ink">Salon Imagery</h4>
                    <ImageUploadField
                      label="Salon Logo"
                      value={salonForm.watch('logo') || ''}
                      onChange={(url) => salonForm.setValue('logo', url)}
                      folder="salons/logos"
                      aspectHint="1:1 square recommended"
                    />
                    <ImageUploadField
                      label="Salon Cover Image"
                      value={salonForm.watch('coverImage') || ''}
                      onChange={(url) => salonForm.setValue('coverImage', url)}
                      folder="salons/covers"
                      aspectHint="16:9 landscape recommended"
                    />
                  </div>

                  {/* Address */}
                  <div className="space-y-5 border-t border-line pt-6">
                    <h4 className="font-heading text-lg font-semibold text-ink">
                      Address &amp; Location
                    </h4>
                    <div className="grid gap-5 sm:grid-cols-2">
                      <div className="space-y-2 sm:col-span-2">
                        <Label htmlFor="s-addr">Full Street Address *</Label>
                        <Input
                          id="s-addr"
                          placeholder="14 Linking Road, Bandra West"
                          {...salonForm.register('address')}
                        />
                        {salonForm.formState.errors.address && (
                          <p className="text-xs text-rose-400">
                            {salonForm.formState.errors.address.message}
                          </p>
                        )}
                      </div>
                      <div className="space-y-2">
                        <Label htmlFor="s-city">City *</Label>
                        <Input id="s-city" placeholder="Mumbai" {...salonForm.register('city')} />
                        {salonForm.formState.errors.city && (
                          <p className="text-xs text-rose-400">
                            {salonForm.formState.errors.city.message}
                          </p>
                        )}
                      </div>
                      <div className="space-y-2">
                        <Label htmlFor="s-state">State *</Label>
                        <Input id="s-state" placeholder="Maharashtra" {...salonForm.register('state')} />
                        {salonForm.formState.errors.state && (
                          <p className="text-xs text-rose-400">
                            {salonForm.formState.errors.state.message}
                          </p>
                        )}
                      </div>
                      <div className="space-y-2">
                        <Label htmlFor="s-postal">PIN Code *</Label>
                        <Input
                          id="s-postal"
                          placeholder="400050"
                          {...salonForm.register('postalCode')}
                        />
                        {salonForm.formState.errors.postalCode && (
                          <p className="text-xs text-rose-400">
                            {salonForm.formState.errors.postalCode.message}
                          </p>
                        )}
                      </div>
                      <div className="space-y-3 sm:col-span-2">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div>
                            <Label>GPS Coordinates (Recommended for Nearby Search)</Label>
                            <p className="text-xs text-ink-muted">
                              Pin your salon&apos;s exact GPS location so nearby customers can
                              discover it on the map.
                            </p>
                          </div>
                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            onClick={handleDetectSalonGps}
                            disabled={locatingGps}
                          >
                            {locatingGps ? (
                              <>
                                <Loader2 className="h-3.5 w-3.5 animate-spin" />
                                Detecting GPS...
                              </>
                            ) : (
                              <>
                                <LocateFixed className="h-3.5 w-3.5 text-champagne" />
                                Use My Current GPS
                              </>
                            )}
                          </Button>
                        </div>
                        <div className="grid grid-cols-2 gap-3">
                          <div className="space-y-2">
                            <Label htmlFor="s-lat">Latitude</Label>
                            <Input
                              id="s-lat"
                              type="number"
                              step="any"
                              placeholder="22.6916"
                              {...salonForm.register('latitude', {
                                setValueAs: (v) => {
                                  if (v === '' || v === null || v === undefined) return null;
                                  const num = Number(v);
                                  return Number.isFinite(num) ? num : null;
                                },
                              })}
                            />
                          </div>
                          <div className="space-y-2">
                            <Label htmlFor="s-lng">Longitude</Label>
                            <Input
                              id="s-lng"
                              type="number"
                              step="any"
                              placeholder="72.8634"
                              {...salonForm.register('longitude', {
                                setValueAs: (v) => {
                                  if (v === '' || v === null || v === undefined) return null;
                                  const num = Number(v);
                                  return Number.isFinite(num) ? num : null;
                                },
                              })}
                            />
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Business Opening Hours */}
                  <div className="space-y-4 border-t border-line pt-6">
                    <div>
                      <h4 className="font-heading text-lg font-semibold text-ink">
                        Business Opening Hours
                      </h4>
                      <p className="text-xs text-ink-muted">
                        Configure opening and closing times for each day of the week.
                      </p>
                    </div>

                    <div className="divide-y divide-line rounded-2xl border border-line bg-elevated">
                      {workingHoursWatch?.map((row, index) => (
                        <div
                          key={row.dayOfWeek}
                          className="grid items-center gap-3 px-4 py-3 sm:grid-cols-12"
                        >
                          <span className="font-medium capitalize text-ink sm:col-span-3">
                            {row.dayOfWeek.toLowerCase()}
                          </span>

                          <label className="flex items-center gap-2 text-xs font-medium text-ink-muted sm:col-span-3">
                            <input
                              type="checkbox"
                              className="h-4 w-4 accent-[#C9A46A]"
                              checked={row.isClosed}
                              onChange={(e) => {
                                const updated = [...workingHoursWatch];
                                updated[index] = {
                                  ...updated[index],
                                  isClosed: e.target.checked,
                                };
                                salonForm.setValue('workingHours', updated, {
                                  shouldValidate: true,
                                });
                              }}
                            />
                            Closed
                          </label>

                          <div className="flex items-center gap-2 sm:col-span-6">
                            <Input
                              type="time"
                              disabled={row.isClosed}
                              value={row.openingTime}
                              onChange={(e) => {
                                const updated = [...workingHoursWatch];
                                updated[index] = {
                                  ...updated[index],
                                  openingTime: e.target.value,
                                };
                                salonForm.setValue('workingHours', updated, {
                                  shouldValidate: true,
                                });
                              }}
                            />
                            <span className="text-xs text-ink-muted">to</span>
                            <Input
                              type="time"
                              disabled={row.isClosed}
                              value={row.closingTime}
                              onChange={(e) => {
                                const updated = [...workingHoursWatch];
                                updated[index] = {
                                  ...updated[index],
                                  closingTime: e.target.value,
                                };
                                salonForm.setValue('workingHours', updated, {
                                  shouldValidate: true,
                                });
                              }}
                            />
                          </div>
                        </div>
                      ))}
                    </div>
                    {salonForm.formState.errors.workingHours && (
                      <p className="text-xs text-rose-400">
                        Please verify that closing times are later than opening times on open days.
                      </p>
                    )}
                  </div>

                  <Button type="submit" size="lg" disabled={saveSalonMutation.isPending}>
                    {saveSalonMutation.isPending ? (
                      <>
                        <Loader2 className="h-4 w-4 animate-spin" />
                        Saving Salon...
                      </>
                    ) : primarySalon ? (
                      'Save Salon Changes'
                    ) : (
                      'Register & Publish Salon'
                    )}
                  </Button>
                </form>
              </CardContent>
            </Card>
          )}

          {activeTab === 'workers' &&
            (!primarySalon ? (
              <Card>
                <CardContent className="p-10 text-center">
                  <p className="font-medium text-ink">
                    Register your salon first before adding staff members.
                  </p>
                  <Button variant="outline" className="mt-4" onClick={() => setActiveTab('salon')}>
                    Go to Salon Registration
                  </Button>
                </CardContent>
              </Card>
            ) : (
              <OwnerWorkersPanel
                salonId={primarySalon.id}
                workers={workersQuery.data || []}
                isLoading={workersQuery.isLoading}
                onOpenAddWorker={() => setWorkerDialogOpen(true)}
              />
            ))}

          <Dialog open={workerDialogOpen} onOpenChange={setWorkerDialogOpen}>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>Create Salon Worker Account</DialogTitle>
                <DialogDescription>
                  Provision credentials for a stylist at {primarySalon?.name}.
                </DialogDescription>
              </DialogHeader>

              {workerFeedback && <FeedbackBanner type="error" message={workerFeedback} />}

              <form
                onSubmit={workerForm.handleSubmit((vals) =>
                  createWorkerMutation.mutate({
                    ...vals,
                    salonId: primarySalon!.id,
                  }),
                )}
                className="space-y-4"
              >
                <div className="grid gap-4 sm:grid-cols-2">
                  <div className="space-y-1.5">
                    <Label>Full Name</Label>
                    <Input placeholder="Aarav Mehta" {...workerForm.register('name')} />
                    {workerForm.formState.errors.name && (
                      <p className="text-xs text-rose-400">
                        {workerForm.formState.errors.name.message}
                      </p>
                    )}
                  </div>
                  <div className="space-y-1.5">
                    <Label>Phone</Label>
                    <Input placeholder="+91 98200 11223" {...workerForm.register('phone')} />
                    {workerForm.formState.errors.phone && (
                      <p className="text-xs text-rose-400">
                        {workerForm.formState.errors.phone.message}
                      </p>
                    )}
                  </div>
                </div>

                <div className="grid gap-4 sm:grid-cols-2">
                  <div className="space-y-1.5">
                    <Label>Work Email</Label>
                    <Input
                      type="email"
                      placeholder="aarav@aurastudio.in"
                      {...workerForm.register('email')}
                    />
                    {workerForm.formState.errors.email && (
                      <p className="text-xs text-rose-400">
                        {workerForm.formState.errors.email.message}
                      </p>
                    )}
                  </div>
                  <div className="space-y-1.5">
                    <Label>Temporary Password</Label>
                    <Input
                      type="password"
                      placeholder="Min 8 chars, upper+num"
                      {...workerForm.register('password')}
                    />
                    {workerForm.formState.errors.password && (
                      <p className="text-xs text-rose-400">
                        {workerForm.formState.errors.password.message}
                      </p>
                    )}
                  </div>
                </div>

                <div className="grid gap-4 sm:grid-cols-2">
                  <div className="space-y-1.5">
                    <Label>Specialization</Label>
                    <Input
                      placeholder="Master Colorist"
                      {...workerForm.register('specialization')}
                    />
                    {workerForm.formState.errors.specialization && (
                      <p className="text-xs text-rose-400">
                        {workerForm.formState.errors.specialization.message}
                      </p>
                    )}
                  </div>
                  <div className="space-y-1.5">
                    <Label>Experience (Years)</Label>
                    <Input
                      type="number"
                      min={0}
                      max={60}
                      {...workerForm.register('experience', {
                        valueAsNumber: true,
                      })}
                    />
                  </div>
                </div>

                <div className="space-y-1.5">
                  <Label>Bio (Optional)</Label>
                  <Textarea placeholder="Short stylist intro..." {...workerForm.register('bio')} />
                </div>

                <Button type="submit" className="w-full" disabled={createWorkerMutation.isPending}>
                  {createWorkerMutation.isPending ? 'Creating...' : 'Create Worker Account'}
                </Button>
              </form>
            </DialogContent>
          </Dialog>

          {activeTab === 'settings' && (
            <Card>
              <CardHeader>
                <CardTitle>Owner Account Settings</CardTitle>
                <CardDescription>Manage your personal owner credentials and photo.</CardDescription>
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
                  onSubmit={ownerProfileForm.handleSubmit((vals) =>
                    updateOwnerProfileMutation.mutate(vals),
                  )}
                  className="space-y-5"
                >
                  <ImageUploadField
                    label="Owner Profile Picture"
                    value={ownerProfileForm.watch('profileImage') || ''}
                    onChange={(url) => ownerProfileForm.setValue('profileImage', url)}
                    folder="avatars"
                  />
                  <div className="grid gap-5 sm:grid-cols-2">
                    <div className="space-y-2">
                      <Label>Full Name</Label>
                      <Input {...ownerProfileForm.register('name')} />
                    </div>
                    <div className="space-y-2">
                      <Label>Phone Number</Label>
                      <Input {...ownerProfileForm.register('phone')} />
                    </div>
                  </div>
                  <Button type="submit" disabled={updateOwnerProfileMutation.isPending}>
                    <CheckCircle2 className="h-4 w-4" />
                    Save Owner Settings
                  </Button>
                </form>
              </CardContent>
            </Card>
          )}
        </PageTransition>
      )}
    </DashboardShell>
  );
}
