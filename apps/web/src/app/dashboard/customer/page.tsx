'use client';
import { Support } from '@/components/dashboard/Support';

import { zodResolver } from '@hookform/resolvers/zod';
import {
  BookingDto,
  BookingStatus,
  getTodayIstDateString,
  UpdateProfileInput,
  updateProfileSchema,
  UserRole,
} from '@stylehub/shared';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  Bell,
  CalendarCheck,
  CalendarClock,
  Clock,
  Heart,
  History,
  LayoutDashboard,
  Loader2,
  Mail,
  MapPin,
  Navigation,
  Phone,
  RefreshCw,
  Star,
  User as UserIcon,
  XCircle,
} from 'lucide-react';
import Link from 'next/link';
import { useEffect, useMemo, useState } from 'react';
import { useForm } from 'react-hook-form';
import { PageTransition } from '@/components/animations/PageTransition';
import { NotificationsPanel } from '@/components/dashboard/NotificationsPanel';
import { StatsCard } from '@/components/dashboard/StatsCard';
import { DashboardShell, SidebarNavItem } from '@/components/layout/dashboard-shell';
import { SalonCard } from '@/components/salons/SalonCard';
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
import {
  cn,
  formatDate,
  formatINR,
  formatLocalYyyyMmDd,
  getBookingStatusBadgeStyle,
  getGoogleMapsDirectionsUrl,
} from '@/lib/utils';
import { QueueHistory } from '@/components/dashboard/LiveQueue';
import { ApplyCoupon } from '@/components/dashboard/Coupons';
import { Rewards } from '@/components/dashboard/Rewards';
import { Changes } from '@/components/dashboard/Changes';
import { Memberships, Orders } from '@/components/dashboard/Memberships';
import { useAuth } from '@/providers/auth-provider';
import { useToast } from '@/providers/toast-provider';

export default function CustomerDashboardPage() {
  const [activeTab, setActiveTab] = useState('overview');
  const [feedback, setFeedback] = useState<{
    type: 'success' | 'error';
    message: string;
  } | null>(null);
  const [inspectBooking, setInspectBooking] = useState<BookingDto | null>(null);
  const [cancelTarget, setCancelTarget] = useState<BookingDto | null>(null);
  const [cancelReason, setCancelReason] = useState('');
  const [reschedTarget, setReschedTarget] = useState<BookingDto | null>(null);
  const [reschedDate, setReschedDate] = useState(() => getTodayIstDateString());
  const [stylist, setStylist] = useState('');
  const [reschedTime, setReschedTime] = useState('');
  const [reviewTarget, setReviewTarget] = useState<BookingDto | null>(null);
  const [reviewRating, setReviewRating] = useState(5);
  const [reviewComment, setReviewComment] = useState('');

  const { refreshUser } = useAuth();
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const profileQuery = useQuery({
    queryKey: ['user-profile'],
    queryFn: async () => (await apiClient.users.getProfile()).data,
  });

  const bookingsQuery = useQuery({
    queryKey: ['my-bookings'],
    queryFn: async () => (await apiClient.bookings.getMy({ limit: 50 })).data,
  });

  const favoritesQuery = useQuery({
    queryKey: ['favorites'],
    queryFn: async () => (await apiClient.favorites.list()).data,
  });

  const unreadQuery = useQuery({
    queryKey: ['notifications-unread'],
    queryFn: async () => (await apiClient.notifications.unreadCount()).data,
  });

  const reschedAvailQuery = useQuery({
    queryKey: [
      'resched-availability',
      reschedTarget?.salonId,
      reschedDate,
      reschedTarget?.serviceId,
      reschedTarget?.workerId,
    ],
    queryFn: async () =>
      (
        await apiClient.availability.getSlots({
          salonId: reschedTarget!.salonId,
          date: reschedDate,
          serviceId: reschedTarget!.serviceId,
        })
      ).data,
    enabled: Boolean(reschedTarget && reschedDate),
  });

  const {
    register,
    handleSubmit,
    reset,
    watch,
    setValue,
    formState: { errors },
  } = useForm<UpdateProfileInput>({
    resolver: zodResolver(updateProfileSchema),
    defaultValues: {
      name: '',
      phone: '',
      profileImage: '',
      address: '',
      city: '',
      state: '',
      postalCode: '',
    },
  });

  useEffect(() => {
    if (profileQuery.data) {
      const u = profileQuery.data;
      reset({
        name: u.name,
        phone: u.phone || '',
        profileImage: u.profileImage || '',
        address: u.customerProfile?.address || '',
        city: u.customerProfile?.city || '',
        state: u.customerProfile?.state || '',
        postalCode: u.customerProfile?.postalCode || '',
        latitude: u.customerProfile?.latitude ?? undefined,
        longitude: u.customerProfile?.longitude ?? undefined,
      });
    }
  }, [profileQuery.data, reset]);

  const updateMutation = useMutation({
    mutationFn: (payload: UpdateProfileInput) => apiClient.users.updateProfile(payload),
    onSuccess: async () => {
      const msg = 'Your personal profile and address were saved.';
      setFeedback({ type: 'success', message: msg });
      toast({ variant: 'success', title: 'Profile Saved', message: msg });
      await queryClient.invalidateQueries({ queryKey: ['user-profile'] });
      await refreshUser();
    },
    onError: (err) => {
      const msg = err instanceof ApiClientError ? err.message : 'Failed to update profile.';
      setFeedback({ type: 'error', message: msg });
      toast({ variant: 'error', title: 'Update Failed', message: msg });
    },
  });

  const cancelMutation = useMutation({
    mutationFn: ({ id, reason }: { id: string; reason?: string }) =>
      apiClient.bookings.cancel(id, { reason }),
    onSuccess: async () => {
      setCancelTarget(null);
      setCancelReason('');
      toast({
        variant: 'info',
        title: 'Appointment Cancelled',
        message: 'The salon has been notified.',
      });
      await queryClient.invalidateQueries({ queryKey: ['my-bookings'] });
    },
    onError: (err) => {
      toast({
        variant: 'error',
        title: 'Cannot Cancel Appointment',
        message: err instanceof ApiClientError ? err.message : 'Cancellation failed.',
      });
    },
  });

  const rescheduleMutation = useMutation({
    mutationFn: ({
      id,
      bookingDate,
      startTime,
    }: {
      id: string;
      bookingDate: string;
      startTime: string;
    }) => apiClient.bookings.reschedule(id, { bookingDate, startTime, workerId: stylist }),
    onSuccess: async () => {
      setReschedTarget(null);
      setReschedTime('');
      toast({
        variant: 'success',
        title: 'Reschedule Requested',
        message: 'Your updated appointment time has been sent to the salon.',
      });
      await queryClient.invalidateQueries({ queryKey: ['my-bookings'] });
    },
    onError: (err) => {
      toast({
        variant: 'error',
        title: 'Reschedule Failed',
        message: err instanceof ApiClientError ? err.message : 'Please pick another slot.',
      });
    },
  });

  const reviewMutation = useMutation({
    mutationFn: () =>
      apiClient.reviews.create({
        salonId: reviewTarget!.salonId,
        bookingId: reviewTarget!.id,
        workerId: reviewTarget!.workerId,
        rating: reviewRating,
        comment: reviewComment,
      }),
    onSuccess: async () => {
      setReviewTarget(null);
      setReviewComment('');
      toast({
        variant: 'success',
        title: 'Review Submitted',
        message: 'Thank you for rating your appointment!',
      });
      await queryClient.invalidateQueries({ queryKey: ['my-bookings'] });
    },
    onError: (err) => {
      toast({
        variant: 'error',
        title: 'Review Failed',
        message: err instanceof ApiClientError ? err.message : 'Could not publish review.',
      });
    },
  });

  const bookings = bookingsQuery.data ?? [];
  const upcomingBookings = useMemo(
    () => bookings.filter((b) => b.status === BookingStatus.ACCEPTED),
    [bookings],
  );
  const pendingBookings = useMemo(
    () => bookings.filter((b) => b.status === BookingStatus.PENDING),
    [bookings],
  );
  const historyBookings = useMemo(
    () =>
      bookings.filter(
        (b) =>
          b.status === BookingStatus.COMPLETED ||
          b.status === BookingStatus.REJECTED ||
          b.status === BookingStatus.NO_SHOW,
      ),
    [bookings],
  );
  const cancelledBookings = useMemo(
    () => bookings.filter((b) => b.status === BookingStatus.CANCELLED),
    [bookings],
  );

  const navItems: SidebarNavItem[] = [
    { id: 'support', label: 'Support', icon: <CalendarClock className="h-4 w-4" /> },
    { id: 'orders', label: 'Orders', icon: <CalendarClock className="h-4 w-4" /> },
    { id: 'memberships', label: 'Memberships', icon: <CalendarClock className="h-4 w-4" /> },
    { id: 'rewards', label: 'Rewards', icon: <CalendarClock className="h-4 w-4" /> },
    { id: 'changes', label: 'Booking changes', icon: <CalendarClock className="h-4 w-4" /> },
    { id: 'queue', label: 'My queue', icon: <CalendarClock className="h-4 w-4" /> },
    { id: 'overview', label: 'Overview', icon: <LayoutDashboard className="h-4 w-4" /> },
    {
      id: 'upcoming',
      label: 'Upcoming Appointments',
      icon: <CalendarCheck className="h-4 w-4" />,
      badge: upcomingBookings.length,
    },
    {
      id: 'pending',
      label: 'Pending Requests',
      icon: <CalendarClock className="h-4 w-4" />,
      badge: pendingBookings.length,
    },
    {
      id: 'history',
      label: 'Booking History',
      icon: <History className="h-4 w-4" />,
    },
    {
      id: 'cancelled',
      label: 'Cancelled',
      icon: <XCircle className="h-4 w-4" />,
    },
    {
      id: 'favorites',
      label: 'Favourite Salons',
      icon: <Heart className="h-4 w-4" />,
      badge: favoritesQuery.data?.length ?? 0,
    },
    {
      id: 'notifications',
      label: 'Notifications',
      icon: <Bell className="h-4 w-4" />,
      badge: unreadQuery.data?.unreadCount ?? 0,
    },
    { id: 'profile', label: 'My Profile', icon: <UserIcon className="h-4 w-4" /> },
  ];

  const profile = profileQuery.data;
  const hasAddress = Boolean(profile?.customerProfile?.address && profile?.customerProfile?.city);

  const renderBookingList = (list: BookingDto[], emptyLabel: string) => {
    if (bookingsQuery.isLoading) {
      return <Skeleton className="h-40 w-full" />;
    }
    if (list.length === 0) {
      return (
        <Card>
          <CardContent className="p-10 text-center">
            <p className="font-medium text-ink">{emptyLabel}</p>
            <Link href="/salons" className="mt-4 inline-block">
              <Button size="sm">Explore Salons &amp; Book</Button>
            </Link>
          </CardContent>
        </Card>
      );
    }

    return (
      <div className="space-y-4">
        {list.map((b) => {
          const canModify =
            b.status === BookingStatus.PENDING || b.status === BookingStatus.ACCEPTED;
          return (
            <Card key={b.id} className="overflow-hidden">
              <CardContent className="flex flex-col justify-between gap-4 p-5 sm:flex-row sm:items-center">
                <div className="space-y-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge className={getBookingStatusBadgeStyle(b.status)}>{b.status}</Badge>
                    <span className="font-mono text-xs text-ink-muted">{b.bookingCode}</span>
                  </div>

                  <div>
                    <h3 className="font-heading text-lg font-semibold text-ink">
                      {b.serviceNameSnapshot} · {formatINR(b.priceSnapshot)}
                    </h3>
                    {b.status === 'ACCEPTED' && <ApplyCoupon id={b.id} />}
                    <p className="text-xs text-ink-muted">
                      {b.salon?.name} · Stylist: {b.worker?.user?.name}
                    </p>
                  </div>

                  <div className="flex flex-wrap gap-4 text-xs text-ink">
                    <span className="inline-flex items-center gap-1">
                      <Clock className="h-3.5 w-3.5 text-champagne" />
                      {formatLocalYyyyMmDd(b.bookingDate)} · {b.startTimeLocal} – {b.endTimeLocal}{' '}
                      IST
                    </span>
                    <span className="inline-flex items-center gap-1 text-ink-muted">
                      <MapPin className="h-3.5 w-3.5 text-champagne" />
                      {b.salon?.address}, {b.salon?.city}
                    </span>
                  </div>
                </div>

                <div className="flex flex-wrap gap-2">
                  <Button size="sm" variant="outline" onClick={() => setInspectBooking(b)}>
                    Details
                  </Button>
                  {canModify && (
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
                      <Button size="sm" variant="destructive" onClick={() => setCancelTarget(b)}>
                        Cancel
                      </Button>
                    </>
                  )}
                  {b.status === BookingStatus.COMPLETED && !b.review && (
                    <Button size="sm" onClick={() => setReviewTarget(b)}>
                      <Star className="h-3.5 w-3.5" />
                      Leave Review
                    </Button>
                  )}
                </div>
              </CardContent>
            </Card>
          );
        })}
      </div>
    );
  };

  return (
    <DashboardShell
      allowedRoles={[UserRole.CUSTOMER]}
      title="Customer Workspace"
      subtitle="Manage appointments, saved salons, notifications, and personal profile"
      navItems={navItems}
      activeTab={activeTab}
      onTabChange={(tab) => {
        setFeedback(null);
        setActiveTab(tab);
      }}
    >
      {profileQuery.isLoading ? (
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          <Skeleton className="h-32" />
          <Skeleton className="h-32" />
          <Skeleton className="h-32" />
          <Skeleton className="h-32" />
        </div>
      ) : (
        <PageTransition>
          {activeTab === 'support' && <Support />}
          {activeTab === 'overview' && (
            <div className="space-y-8">
              <div className="flex flex-col justify-between gap-5 rounded-3xl border border-champagne/30 bg-gradient-to-r from-elevated via-surface to-canvas p-6 sm:flex-row sm:items-center sm:p-8">
                <div className="space-y-2">
                  <Badge variant="bronze">Member Concierge</Badge>
                  <h2 className="font-heading text-2xl font-semibold text-ink sm:text-3xl">
                    Welcome back,{' '}
                    <span className="font-serif italic font-medium text-accent-ink">
                      {profile?.name}
                    </span>
                  </h2>
                  <p className="max-w-xl text-sm text-ink-muted">
                    Track confirmed appointments, pending salon requests, and instant status updates
                    in Asia/Kolkata time.
                  </p>
                </div>
                <div className="flex flex-wrap gap-3">
                  <Link href="/salons">
                    <Button variant="outline">Explore Salons</Button>
                  </Link>
                  <Link href="/book">
                    <Button>Book Appointment</Button>
                  </Link>
                </div>
              </div>

              <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
                <StatsCard
                  tone="emerald"
                  label="Upcoming Confirmed"
                  value={upcomingBookings.length}
                  icon={<CalendarCheck className="h-5 w-5 text-emerald-500" />}
                  sublabel="Accepted salon appointments"
                />
                <StatsCard
                  tone="amber"
                  label="Pending Requests"
                  value={pendingBookings.length}
                  icon={<CalendarClock className="h-5 w-5 text-amber-500" />}
                  sublabel="Awaiting salon confirmation"
                />
                <StatsCard
                  tone="gold"
                  label="Favourite Salons"
                  value={favoritesQuery.data?.length ?? 0}
                  icon={<Heart className="h-5 w-5 text-champagne" />}
                  sublabel="Saved verified studios"
                />
                <StatsCard
                  label="Completed Visits"
                  value={bookings.filter((b) => b.status === BookingStatus.COMPLETED).length}
                  icon={<Star className="h-5 w-5 text-champagne" />}
                  sublabel={`Member since ${formatDate(profile?.createdAt)}`}
                />
              </div>

              {/* AI Style Studio Quick Launch */}
              <div className="flex flex-col items-start justify-between gap-4 rounded-2xl border border-champagne/35 bg-surface p-5 sm:flex-row sm:items-center">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-[0.16em] text-champagne">
                    AI Style Studio
                  </p>
                  <p className="mt-1 font-heading text-lg font-semibold text-ink">
                    Try Virtual Hairstyles, Analyze Face Shape &amp; Manage My AI Styles
                  </p>
                </div>
                <div className="flex flex-wrap gap-2">
                  <Link href="/ai-studio/hairstyle-try-on">
                    <Button size="sm">Virtual Try-On</Button>
                  </Link>
                  <Link href="/ai-studio/my-styles">
                    <Button size="sm" variant="outline">
                      My AI Styles
                    </Button>
                  </Link>
                </div>
              </div>

              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <h3 className="font-heading text-xl font-semibold text-ink">
                    Recent Appointments
                  </h3>
                  <Button variant="ghost" size="sm" onClick={() => setActiveTab('upcoming')}>
                    View all &rarr;
                  </Button>
                </div>
                {renderBookingList(
                  bookings.slice(0, 3),
                  'You have no appointments yet. Discover nearby salons to book your first visit.',
                )}
              </div>
            </div>
          )}

          {activeTab === 'upcoming' &&
            renderBookingList(upcomingBookings, 'No confirmed upcoming appointments right now.')}

          {activeTab === 'pending' &&
            renderBookingList(pendingBookings, 'No pending booking requests.')}

          {activeTab === 'history' &&
            renderBookingList(
              historyBookings,
              'Your completed and past appointments will appear here.',
            )}

          {activeTab === 'cancelled' &&
            renderBookingList(cancelledBookings, 'No cancelled appointments.')}

          {activeTab === 'favorites' && (
            <div className="space-y-5">
              <h2 className="font-heading text-2xl font-semibold text-ink">Favourite Salons</h2>
              {favoritesQuery.isLoading ? (
                <Skeleton className="h-64 w-full" />
              ) : !favoritesQuery.data?.length ? (
                <Card>
                  <CardContent className="p-10 text-center">
                    <p className="text-sm text-ink-muted">
                      You have not saved any favourite salons yet.
                    </p>
                    <Link href="/salons" className="mt-4 inline-block">
                      <Button size="sm">Discover Salons</Button>
                    </Link>
                  </CardContent>
                </Card>
              ) : (
                <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
                  {favoritesQuery.data.map((fav) => (
                    <SalonCard key={fav.id} salon={fav.salon} />
                  ))}
                </div>
              )}
            </div>
          )}

          {activeTab === 'orders' && <Orders />}
          {activeTab === 'memberships' && <Memberships />}
          {activeTab === 'rewards' && <Rewards />}
          {activeTab === 'changes' && <Changes />}
          {activeTab === 'queue' && <QueueHistory />}
          {activeTab === 'notifications' && <NotificationsPanel />}

          {activeTab === 'profile' && (
            <Card>
              <CardHeader>
                <CardTitle>Personal Information &amp; Saved Location</CardTitle>
                <CardDescription>
                  Keep your contact details, avatar, and address up to date for nearby discovery.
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
                  onSubmit={handleSubmit((values) => updateMutation.mutate(values))}
                  className="space-y-6"
                >
                  <ImageUploadField
                    label="Profile Picture"
                    value={watch('profileImage') || ''}
                    onChange={(url) => setValue('profileImage', url)}
                    folder="avatars"
                    aspectHint="Square JPEG/PNG/WebP up to 5MB"
                  />

                  <div className="grid gap-5 sm:grid-cols-2">
                    <div className="space-y-2">
                      <Label htmlFor="name">Full Name</Label>
                      <Input id="name" {...register('name')} />
                      {errors.name && (
                        <p className="text-xs text-rose-500">{errors.name.message}</p>
                      )}
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="phone">Phone Number</Label>
                      <Input id="phone" {...register('phone')} />
                      {errors.phone && (
                        <p className="text-xs text-rose-500">{errors.phone.message}</p>
                      )}
                    </div>
                  </div>

                  <div className="border-t border-line pt-5">
                    <h4 className="mb-4 font-heading text-lg font-semibold text-ink">
                      Saved Address &amp; Location
                    </h4>
                    <div className="grid gap-5 sm:grid-cols-2">
                      <div className="space-y-2 sm:col-span-2">
                        <Label htmlFor="address">Street Address</Label>
                        <Input id="address" {...register('address')} />
                      </div>
                      <div className="space-y-2">
                        <Label htmlFor="city">City</Label>
                        <Input id="city" {...register('city')} />
                      </div>
                      <div className="space-y-2">
                        <Label htmlFor="state">State</Label>
                        <Input id="state" {...register('state')} />
                      </div>
                      <div className="space-y-2">
                        <Label htmlFor="postalCode">Postal Code</Label>
                        <Input id="postalCode" {...register('postalCode')} />
                      </div>
                    </div>
                    {hasAddress && (
                      <p className="mt-2 text-xs text-ink-muted">
                        Saved location: {profile?.customerProfile?.city},{' '}
                        {profile?.customerProfile?.state}
                      </p>
                    )}
                  </div>

                  <Button type="submit" disabled={updateMutation.isPending}>
                    {updateMutation.isPending ? (
                      <>
                        <Loader2 className="h-4 w-4 animate-spin" />
                        Saving Changes...
                      </>
                    ) : (
                      'Save Profile'
                    )}
                  </Button>
                </form>
              </CardContent>
            </Card>
          )}
        </PageTransition>
      )}

      {/* Inspect Booking Details & Contact Salon Modal */}
      <Dialog open={Boolean(inspectBooking)} onOpenChange={(o) => !o && setInspectBooking(null)}>
        <DialogContent className="max-w-lg">
          {inspectBooking && (
            <>
              <DialogHeader>
                <div className="flex items-center gap-2">
                  <Badge className={getBookingStatusBadgeStyle(inspectBooking.status)}>
                    {inspectBooking.status}
                  </Badge>
                  <span className="font-mono text-xs text-ink-muted">
                    {inspectBooking.bookingCode}
                  </span>
                </div>
                <DialogTitle className="pt-2">{inspectBooking.serviceNameSnapshot}</DialogTitle>
                <DialogDescription>
                  {inspectBooking.salon?.name} · {formatLocalYyyyMmDd(inspectBooking.bookingDate)}{' '}
                  at {inspectBooking.startTimeLocal} IST
                </DialogDescription>
              </DialogHeader>

              <div className="space-y-4 text-sm">
                <div className="grid grid-cols-2 gap-3 rounded-2xl border border-line bg-elevated p-4 text-xs">
                  <div>
                    <span className="text-ink-muted">Price &amp; Duration</span>
                    <p className="mt-1 font-semibold text-ink">
                      {formatINR(inspectBooking.priceSnapshot)} · {inspectBooking.durationSnapshot}{' '}
                      min
                    </p>
                  </div>
                  <div>
                    <span className="text-ink-muted">Assigned Stylist</span>
                    <p className="mt-1 font-semibold text-ink">
                      {inspectBooking.worker?.user?.name}
                    </p>
                  </div>
                  <div className="col-span-2">
                    <span className="text-ink-muted">Salon Address</span>
                    <p className="mt-1 font-medium text-ink">
                      {inspectBooking.salon?.address}, {inspectBooking.salon?.city}
                    </p>
                  </div>
                </div>

                {inspectBooking.notes && (
                  <div className="rounded-xl border border-line bg-canvas p-3 text-xs text-ink-muted">
                    <strong className="text-ink">Your Notes:</strong> {inspectBooking.notes}
                  </div>
                )}

                {inspectBooking.rejectionReason && (
                  <FeedbackBanner
                    type="error"
                    message={`Rejection Note: ${inspectBooking.rejectionReason}`}
                  />
                )}

                {inspectBooking.cancellationReason && (
                  <FeedbackBanner
                    type="info"
                    message={`Cancellation Note: ${inspectBooking.cancellationReason}`}
                  />
                )}

                <div className="flex flex-wrap gap-2 border-t border-line pt-4">
                  {inspectBooking.salon?.phone && (
                    <a href={`tel:${inspectBooking.salon.phone}`}>
                      <Button size="sm" variant="outline">
                        <Phone className="h-3.5 w-3.5 text-champagne" />
                        Call Salon
                      </Button>
                    </a>
                  )}
                  {inspectBooking.salon?.email && (
                    <a href={`mailto:${inspectBooking.salon.email}`}>
                      <Button size="sm" variant="outline">
                        <Mail className="h-3.5 w-3.5 text-champagne" />
                        Email Salon
                      </Button>
                    </a>
                  )}
                  {inspectBooking.salon && (
                    <a
                      href={getGoogleMapsDirectionsUrl(inspectBooking.salon)}
                      target="_blank"
                      rel="noreferrer"
                    >
                      <Button size="sm" variant="outline">
                        <Navigation className="h-3.5 w-3.5 text-champagne" />
                        Directions
                      </Button>
                    </a>
                  )}
                </div>
              </div>
            </>
          )}
        </DialogContent>
      </Dialog>

      {/* Cancel Modal */}
      <Dialog open={Boolean(cancelTarget)} onOpenChange={(o) => !o && setCancelTarget(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Cancel Appointment</DialogTitle>
            <DialogDescription>
              {cancelTarget?.salon?.cancellationPolicy ||
                `Cancellations are allowed up to ${cancelTarget?.salon?.cancellationWindowMinutes ?? 120} minutes before the appointment.`}
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div className="space-y-1.5">
              <Label>Reason (Optional)</Label>
              <Textarea
                value={cancelReason}
                onChange={(e) => setCancelReason(e.target.value)}
                placeholder="Let the salon know why you are cancelling..."
              />
            </div>
            <div className="flex justify-end gap-2">
              <Button variant="outline" onClick={() => setCancelTarget(null)}>
                Keep Appointment
              </Button>
              <Button
                variant="destructive"
                disabled={cancelMutation.isPending}
                onClick={() =>
                  cancelTarget &&
                  cancelMutation.mutate({
                    id: cancelTarget.id,
                    reason: cancelReason.trim() || undefined,
                  })
                }
              >
                {cancelMutation.isPending ? 'Cancelling...' : 'Confirm Cancel'}
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* Reschedule Modal */}
      <Dialog open={Boolean(reschedTarget)} onOpenChange={(o) => !o && setReschedTarget(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Reschedule Appointment</DialogTitle>
            <DialogDescription>
              Choose a new available date and time in Asia/Kolkata for{' '}
              {reschedTarget?.serviceNameSnapshot}.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div className="space-y-1.5">
              <Label>New Date</Label>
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
                <Skeleton className="h-24 w-full" />
              ) : !reschedAvailQuery.data?.slots.length ? (
                <p className="text-xs text-ink-muted">
                  {reschedAvailQuery.data?.closureReason || 'No slots available on this date.'}
                </p>
              ) : (
                <div className="grid grid-cols-4 gap-2">
                  {reschedAvailQuery.data.slots.flatMap((s) =>
                    s.availableWorkers.map((w) => (
                      <button
                        key={s.startTime + w.id}
                        type="button"
                        onClick={() => {
                          setReschedTime(s.startTime);
                          setStylist(w.id);
                        }}
                        className={cn(
                          'rounded-xl border py-2 text-xs font-semibold transition-colors',
                          reschedTime === s.startTime && stylist === w.id
                            ? 'border-champagne bg-champagne text-[#08090D]'
                            : 'border-line bg-canvas text-ink hover:border-champagne',
                        )}
                      >
                        {s.startTime} | {w.name}
                      </button>
                    )),
                  )}
                </div>
              )}
            </div>
            <div className="flex justify-end gap-2">
              <Button variant="outline" onClick={() => setReschedTarget(null)}>
                Cancel
              </Button>
              <Button
                disabled={!reschedTime || rescheduleMutation.isPending}
                onClick={() =>
                  reschedTarget &&
                  rescheduleMutation.mutate({
                    id: reschedTarget.id,
                    bookingDate: reschedDate,
                    startTime: reschedTime,
                  })
                }
              >
                {rescheduleMutation.isPending ? 'Updating...' : 'Confirm Reschedule'}
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* Review Modal */}
      <Dialog open={Boolean(reviewTarget)} onOpenChange={(o) => !o && setReviewTarget(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Rate Your Visit</DialogTitle>
            <DialogDescription>
              {reviewTarget?.salon?.name} · {reviewTarget?.serviceNameSnapshot}
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div className="flex items-center gap-2">
              {[1, 2, 3, 4, 5].map((star) => (
                <button
                  key={star}
                  type="button"
                  onClick={() => setReviewRating(star)}
                  className="p-1"
                >
                  <Star
                    className={cn(
                      'h-6 w-6',
                      star <= reviewRating ? 'fill-champagne text-champagne' : 'text-ink-muted',
                    )}
                  />
                </button>
              ))}
            </div>
            <Textarea
              value={reviewComment}
              onChange={(e) => setReviewComment(e.target.value)}
              placeholder="Share your feedback about the stylist and service..."
            />
            <div className="flex justify-end gap-2">
              <Button variant="outline" onClick={() => setReviewTarget(null)}>
                Close
              </Button>
              <Button
                disabled={reviewComment.trim().length < 5 || reviewMutation.isPending}
                onClick={() => reviewMutation.mutate()}
              >
                {reviewMutation.isPending ? 'Submitting...' : 'Submit Review'}
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </DashboardShell>
  );
}
