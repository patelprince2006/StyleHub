'use client';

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
  Building2,
  CheckCircle2,
  Clock,
  LayoutDashboard,
  Loader2,
  Plus,
  Settings,
  ShieldCheck,
  Sparkles,
  UserPlus,
  Users,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { PageTransition } from '@/components/animations/PageTransition';
import { StatsCard } from '@/components/dashboard/StatsCard';
import { DashboardShell, SidebarNavItem } from '@/components/layout/dashboard-shell';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import { ImageUploadField } from '@/components/ui/image-upload-field';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Skeleton } from '@/components/ui/skeleton';
import { Textarea } from '@/components/ui/textarea';
import { FeedbackBanner } from '@/components/ui/toast-banner';
import { apiClient, ApiClientError } from '@/lib/api-client';
import { cn, getVerificationBadgeStyle } from '@/lib/utils';
import { useAuth } from '@/providers/auth-provider';
import { useToast } from '@/providers/toast-provider';

const DEFAULT_WORKING_HOURS: WorkingHourInput[] = DAYS_OF_WEEK_ORDER.map((day) => ({
  dayOfWeek: day,
  openingTime: '09:30',
  closingTime: '20:00',
  isClosed: day === DayOfWeek.SUNDAY,
}));

export default function OwnerDashboardPage() {
  const [activeTab, setActiveTab] = useState('overview');
  const [feedback, setFeedback] = useState<{
    type: 'success' | 'error';
    message: string;
  } | null>(null);
  const [workerDialogOpen, setWorkerDialogOpen] = useState(false);
  const [workerFeedback, setWorkerFeedback] = useState<string | null>(null);
  const { user, refreshUser } = useAuth();
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const salonsQuery = useQuery({
    queryKey: ['owner-salons'],
    queryFn: async () => (await apiClient.salons.getMySalons(1, 10)).data,
  });

  const primarySalon = salonsQuery.data?.[0];

  const workersQuery = useQuery({
    queryKey: ['owner-workers', primarySalon?.id],
    queryFn: async () =>
      (await apiClient.workers.getMySalonForOwner({ salonId: primarySalon?.id })).data,
    enabled: Boolean(primarySalon?.id),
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
        latitude: primarySalon.latitude ?? undefined,
        longitude: primarySalon.longitude ?? undefined,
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
          : 'Salon submitted for administrator verification.');
      setFeedback({ type: 'success', message: msg });
      toast({ variant: 'success', title: 'Salon Saved', message: msg });
      await queryClient.invalidateQueries({ queryKey: ['owner-salons'] });
    },
    onError: (err) => {
      const msg =
        err instanceof ApiClientError ? err.message : 'Could not save salon details.';
      setFeedback({ type: 'error', message: msg });
      toast({ variant: 'error', title: 'Save Failed', message: msg });
    },
  });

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

  const toggleWorkerActiveMutation = useMutation({
    mutationFn: ({ id, isActive }: { id: string; isActive: boolean }) =>
      apiClient.workers.update(id, { isActive }),
    onSuccess: async () => {
      toast({
        variant: 'info',
        title: 'Roster Updated',
        message: 'Staff member active status updated.',
      });
      await queryClient.invalidateQueries({ queryKey: ['owner-workers'] });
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
      const msg =
        err instanceof ApiClientError ? err.message : 'Failed to save owner settings.';
      setFeedback({ type: 'error', message: msg });
      toast({ variant: 'error', title: 'Save Failed', message: msg });
    },
  });

  const navItems: SidebarNavItem[] = [
    { id: 'overview', label: 'Overview', icon: <LayoutDashboard className="h-4 w-4" /> },
    {
      id: 'salon',
      label: primarySalon ? 'Salon Profile & Hours' : 'Register Salon',
      icon: <Building2 className="h-4 w-4" />,
    },
    {
      id: 'team',
      label: 'Staff & Stylists',
      icon: <Users className="h-4 w-4" />,
      badge: workersQuery.data?.length ?? primarySalon?._count?.workers ?? 0,
    },
    { id: 'settings', label: 'Account Settings', icon: <Settings className="h-4 w-4" /> },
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
      {salonsQuery.isLoading ? (
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          <Skeleton className="h-32" />
          <Skeleton className="h-32" />
          <Skeleton className="h-32" />
          <Skeleton className="h-32" />
        </div>
      ) : (
        <PageTransition>
          {activeTab === 'overview' && (
            <div className="space-y-7">
              {!primarySalon ? (
                <div className="flex flex-col items-start justify-between gap-5 rounded-3xl border border-[#C9A46A]/40 bg-gradient-to-r from-[#1E1A14] via-[#171A23] to-[#11131A] p-6 sm:flex-row sm:items-center sm:p-8">
                  <div className="space-y-2">
                    <Badge variant="bronze">Action Required</Badge>
                    <h2 className="font-heading text-2xl font-semibold text-[#F8F7F4]">
                      Complete Your Salon Registration
                    </h2>
                    <p className="max-w-xl text-sm text-[#A5A5AC]">
                      Submit your salon profile, imagery, location, and weekly operating hours for administrator verification.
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
                      ? 'border-rose-500/35 bg-rose-950/20'
                      : primarySalon.verificationStatus === VerificationStatus.APPROVED
                        ? 'border-emerald-500/35 bg-emerald-950/20'
                        : 'border-amber-500/35 bg-amber-950/20',
                  )}
                >
                  <div className="space-y-2">
                    <div className="flex items-center gap-2.5">
                      <Badge
                        className={getVerificationBadgeStyle(
                          primarySalon.verificationStatus,
                        )}
                      >
                        {primarySalon.verificationStatus}
                      </Badge>
                      <span className="text-xs font-medium text-[#A5A5AC]">
                        {primarySalon.name}
                      </span>
                    </div>
                    <h2 className="font-heading text-2xl font-semibold text-[#F8F7F4]">
                      {primarySalon.verificationStatus === VerificationStatus.APPROVED
                        ? 'Your Salon Is Verified & Ready for Phase 2'
                        : primarySalon.verificationStatus === VerificationStatus.PENDING
                          ? 'Verification Review In Progress'
                          : primarySalon.verificationStatus === VerificationStatus.REJECTED
                            ? 'Verification Requires Updates'
                            : 'Salon Account Suspended'}
                    </h2>
                    {primarySalon.rejectionReason && (
                      <p className="flex items-start gap-2 text-sm text-rose-200">
                        <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-rose-400" />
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
              <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
                <StatsCard
                  tone="gold"
                  label="Verification Status"
                  value={primarySalon?.verificationStatus || 'NOT REGISTERED'}
                  icon={<ShieldCheck className="h-5 w-5 text-[#C9A46A]" />}
                  sublabel={
                    primarySalon?.verificationStatus === VerificationStatus.APPROVED
                      ? 'Eligible for Phase 2 bookings'
                      : 'Admin review required'
                  }
                />

                <StatsCard
                  label="Registered Stylists"
                  value={
                    workersQuery.data?.length ?? primarySalon?._count?.workers ?? 0
                  }
                  icon={<Users className="h-5 w-5 text-[#C9A46A]" />}
                  sublabel={
                    <button
                      type="button"
                      onClick={() => setActiveTab('team')}
                      className="font-semibold text-[#E8D4B0] hover:underline"
                    >
                      Manage staff roster &rarr;
                    </button>
                  }
                />

                <StatsCard
                  label="Open Days / Week"
                  value={`${
                    primarySalon?.workingHours?.filter((h) => !h.isClosed).length ?? 0
                  } Days`}
                  icon={<Clock className="h-5 w-5 text-[#C9A46A]" />}
                  sublabel="Configured weekly schedule"
                />

                <StatsCard
                  label="Booking Engine"
                  value="Coming Phase 2"
                  icon={<Sparkles className="h-5 w-5 text-[#C9A46A]" />}
                  sublabel="Service menus & calendars unlock next"
                />
              </div>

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
                        const row = primarySalon.workingHours?.find(
                          (h) => h.dayOfWeek === day,
                        );
                        return (
                          <div
                            key={day}
                            className="flex items-center justify-between rounded-xl border border-white/10 bg-[#11131A] px-3.5 py-2.5 text-xs"
                          >
                            <span className="font-medium capitalize text-[#F8F7F4]">
                              {day.toLowerCase()}
                            </span>
                            <span
                              className={
                                !row || row.isClosed
                                  ? 'text-rose-300'
                                  : 'text-[#E8D4B0]'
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

          {activeTab === 'salon' && (
            <Card>
              <CardHeader>
                <CardTitle>
                  {primarySalon
                    ? 'Salon Profile, Branding & Business Hours'
                    : 'Register Your Salon for Verification'}
                </CardTitle>
                <CardDescription>
                  Complete all required studio details. New registrations enter Pending verification status.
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
                  onSubmit={salonForm.handleSubmit((values) =>
                    saveSalonMutation.mutate(values),
                  )}
                  className="space-y-8"
                >
                  <div className="grid gap-5 sm:grid-cols-2">
                    <div className="space-y-2">
                      <Label htmlFor="s-name">Salon Name *</Label>
                      <Input
                        id="s-name"
                        placeholder="Atelier Lumière SoHo"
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
                        className="flex h-11 w-full rounded-xl border border-white/10 bg-[#11131A] px-3.5 text-sm text-[#F8F7F4] focus:border-[#C9A46A] focus:outline-none"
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
                        placeholder="concierge@atelier.com"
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
                        placeholder="+1 555 390 1100"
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
                  <div className="space-y-5 border-t border-white/10 pt-6">
                    <h4 className="font-heading text-lg font-semibold text-[#F8F7F4]">
                      Salon Imagery
                    </h4>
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
                  <div className="space-y-5 border-t border-white/10 pt-6">
                    <h4 className="font-heading text-lg font-semibold text-[#F8F7F4]">
                      Address &amp; Location
                    </h4>
                    <div className="grid gap-5 sm:grid-cols-2">
                      <div className="space-y-2 sm:col-span-2">
                        <Label htmlFor="s-addr">Full Street Address *</Label>
                        <Input
                          id="s-addr"
                          placeholder="128 Mercer Street, Suite 2F"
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
                        <Input
                          id="s-city"
                          placeholder="New York"
                          {...salonForm.register('city')}
                        />
                        {salonForm.formState.errors.city && (
                          <p className="text-xs text-rose-400">
                            {salonForm.formState.errors.city.message}
                          </p>
                        )}
                      </div>
                      <div className="space-y-2">
                        <Label htmlFor="s-state">State / Province *</Label>
                        <Input
                          id="s-state"
                          placeholder="NY"
                          {...salonForm.register('state')}
                        />
                        {salonForm.formState.errors.state && (
                          <p className="text-xs text-rose-400">
                            {salonForm.formState.errors.state.message}
                          </p>
                        )}
                      </div>
                      <div className="space-y-2">
                        <Label htmlFor="s-postal">Postal Code *</Label>
                        <Input
                          id="s-postal"
                          placeholder="10012"
                          {...salonForm.register('postalCode')}
                        />
                        {salonForm.formState.errors.postalCode && (
                          <p className="text-xs text-rose-400">
                            {salonForm.formState.errors.postalCode.message}
                          </p>
                        )}
                      </div>
                      <div className="grid grid-cols-2 gap-3">
                        <div className="space-y-2">
                          <Label htmlFor="s-lat">Latitude (Optional)</Label>
                          <Input
                            id="s-lat"
                            type="number"
                            step="any"
                            placeholder="40.7243"
                            {...salonForm.register('latitude', {
                              setValueAs: (v) => (v === '' ? null : Number(v)),
                            })}
                          />
                        </div>
                        <div className="space-y-2">
                          <Label htmlFor="s-lng">Longitude (Optional)</Label>
                          <Input
                            id="s-lng"
                            type="number"
                            step="any"
                            placeholder="-73.9988"
                            {...salonForm.register('longitude', {
                              setValueAs: (v) => (v === '' ? null : Number(v)),
                            })}
                          />
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Business Opening Hours */}
                  <div className="space-y-4 border-t border-white/10 pt-6">
                    <div>
                      <h4 className="font-heading text-lg font-semibold text-[#F8F7F4]">
                        Business Opening Hours
                      </h4>
                      <p className="text-xs text-[#A5A5AC]">
                        Configure opening and closing times for each day of the week.
                      </p>
                    </div>

                    <div className="divide-y divide-white/10 rounded-2xl border border-white/10 bg-[#11131A]">
                      {workingHoursWatch?.map((row, index) => (
                        <div
                          key={row.dayOfWeek}
                          className="grid items-center gap-3 px-4 py-3 sm:grid-cols-12"
                        >
                          <span className="font-medium capitalize text-[#F8F7F4] sm:col-span-3">
                            {row.dayOfWeek.toLowerCase()}
                          </span>

                          <label className="flex items-center gap-2 text-xs font-medium text-[#A5A5AC] sm:col-span-3">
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
                            <span className="text-xs text-[#A5A5AC]">to</span>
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

                  <Button
                    type="submit"
                    size="lg"
                    disabled={saveSalonMutation.isPending}
                  >
                    {saveSalonMutation.isPending ? (
                      <>
                        <Loader2 className="h-4 w-4 animate-spin" />
                        Saving Salon...
                      </>
                    ) : primarySalon ? (
                      'Save Salon Changes'
                    ) : (
                      'Submit Salon for Verification'
                    )}
                  </Button>
                </form>
              </CardContent>
            </Card>
          )}

          {activeTab === 'team' && (
            <div className="space-y-6">
              {feedback && (
                <FeedbackBanner type={feedback.type} message={feedback.message} />
              )}

              <div className="flex flex-wrap items-center justify-between gap-4">
                <div>
                  <h2 className="font-heading text-2xl font-semibold text-[#F8F7F4]">
                    Salon Staff &amp; Stylists
                  </h2>
                  <p className="text-sm text-[#A5A5AC]">
                    Create dedicated worker accounts scoped strictly to your salon.
                  </p>
                </div>

                <Dialog open={workerDialogOpen} onOpenChange={setWorkerDialogOpen}>
                  <DialogTrigger asChild>
                    <Button disabled={!primarySalon}>
                      <UserPlus className="h-4 w-4" />
                      Add Stylist / Worker
                    </Button>
                  </DialogTrigger>
                  <DialogContent>
                    <DialogHeader>
                      <DialogTitle>Create Salon Worker Account</DialogTitle>
                      <DialogDescription>
                        Provision credentials for a stylist at {primarySalon?.name}.
                      </DialogDescription>
                    </DialogHeader>

                    {workerFeedback && (
                      <FeedbackBanner type="error" message={workerFeedback} />
                    )}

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
                          <Input
                            placeholder="Julian Moreau"
                            {...workerForm.register('name')}
                          />
                          {workerForm.formState.errors.name && (
                            <p className="text-xs text-rose-400">
                              {workerForm.formState.errors.name.message}
                            </p>
                          )}
                        </div>
                        <div className="space-y-1.5">
                          <Label>Phone</Label>
                          <Input
                            placeholder="+1 555 390 1144"
                            {...workerForm.register('phone')}
                          />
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
                            placeholder="julian@atelier.com"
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
                        <Textarea
                          placeholder="Short stylist intro..."
                          {...workerForm.register('bio')}
                        />
                      </div>

                      <Button
                        type="submit"
                        className="w-full"
                        disabled={createWorkerMutation.isPending}
                      >
                        {createWorkerMutation.isPending
                          ? 'Creating...'
                          : 'Create Worker Account'}
                      </Button>
                    </form>
                  </DialogContent>
                </Dialog>
              </div>

              {!primarySalon ? (
                <Card>
                  <CardContent className="p-10 text-center">
                    <p className="font-medium text-[#F8F7F4]">
                      Register your salon first before adding staff members.
                    </p>
                    <Button
                      variant="outline"
                      className="mt-4"
                      onClick={() => setActiveTab('salon')}
                    >
                      Go to Salon Registration
                    </Button>
                  </CardContent>
                </Card>
              ) : workersQuery.isLoading ? (
                <Skeleton className="h-44 w-full" />
              ) : !workersQuery.data || workersQuery.data.length === 0 ? (
                <Card>
                  <CardContent className="p-10 text-center">
                    <Users className="mx-auto h-8 w-8 text-[#C9A46A]" />
                    <p className="mt-3 font-medium text-[#F8F7F4]">
                      No staff members added yet
                    </p>
                    <p className="mt-1 text-sm text-[#A5A5AC]">
                      Invite your first stylist or technician under {primarySalon.name}.
                    </p>
                  </CardContent>
                </Card>
              ) : (
                <Card>
                  <CardContent className="p-0">
                    <div className="overflow-x-auto">
                      <table className="w-full text-left text-sm">
                        <thead>
                          <tr className="border-b border-white/10 text-xs uppercase tracking-wider text-[#A5A5AC]">
                            <th className="px-6 py-4">Stylist</th>
                            <th className="px-6 py-4">Specialization</th>
                            <th className="px-6 py-4">Experience</th>
                            <th className="px-6 py-4">Status</th>
                            <th className="px-6 py-4 text-right">Action</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-white/10">
                          {workersQuery.data.map((worker) => (
                            <tr
                              key={worker.id}
                              className="transition-colors hover:bg-white/[0.02]"
                            >
                              <td className="px-6 py-4">
                                <p className="font-semibold text-[#F8F7F4]">
                                  {worker.user?.name}
                                </p>
                                <p className="text-xs text-[#A5A5AC]">
                                  {worker.user?.email} · {worker.user?.phone}
                                </p>
                              </td>
                              <td className="px-6 py-4 text-[#E8D4B0]">
                                {worker.specialization}
                              </td>
                              <td className="px-6 py-4 text-[#A5A5AC]">
                                {worker.experience} yrs
                              </td>
                              <td className="px-6 py-4">
                                <Badge
                                  className={
                                    worker.user?.isActive
                                      ? 'border-emerald-500/30 bg-emerald-500/15 text-emerald-300'
                                      : 'border-zinc-500/30 bg-zinc-500/15 text-zinc-300'
                                  }
                                >
                                  {worker.user?.isActive ? 'Active' : 'Inactive'}
                                </Badge>
                              </td>
                              <td className="px-6 py-4 text-right">
                                <Button
                                  size="sm"
                                  variant="outline"
                                  disabled={toggleWorkerActiveMutation.isPending}
                                  onClick={() =>
                                    toggleWorkerActiveMutation.mutate({
                                      id: worker.id,
                                      isActive: !worker.user?.isActive,
                                    })
                                  }
                                >
                                  {worker.user?.isActive ? 'Deactivate' : 'Activate'}
                                </Button>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </CardContent>
                </Card>
              )}
            </div>
          )}

          {activeTab === 'settings' && (
            <Card>
              <CardHeader>
                <CardTitle>Owner Account Settings</CardTitle>
                <CardDescription>
                  Manage your personal owner credentials and photo.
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
                  onSubmit={ownerProfileForm.handleSubmit((vals) =>
                    updateOwnerProfileMutation.mutate(vals),
                  )}
                  className="space-y-5"
                >
                  <ImageUploadField
                    label="Owner Profile Picture"
                    value={ownerProfileForm.watch('profileImage') || ''}
                    onChange={(url) =>
                      ownerProfileForm.setValue('profileImage', url)
                    }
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
                  <Button
                    type="submit"
                    disabled={updateOwnerProfileMutation.isPending}
                  >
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
