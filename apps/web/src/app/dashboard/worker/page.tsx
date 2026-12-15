'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import {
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
  Building2,
  Clock,
  LayoutDashboard,
  Loader2,
  MapPin,
  Phone,
  Settings,
  ShieldCheck,
  User as UserIcon,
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
import { ImageUploadField } from '@/components/ui/image-upload-field';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Skeleton } from '@/components/ui/skeleton';
import { Textarea } from '@/components/ui/textarea';
import { FeedbackBanner } from '@/components/ui/toast-banner';
import { apiClient, ApiClientError } from '@/lib/api-client';
import { getVerificationBadgeStyle } from '@/lib/utils';
import { useAuth } from '@/providers/auth-provider';
import { useToast } from '@/providers/toast-provider';

const NAV_ITEMS: SidebarNavItem[] = [
  { id: 'overview', label: 'Overview', icon: <LayoutDashboard className="h-4 w-4" /> },
  { id: 'profile', label: 'Stylist Profile', icon: <UserIcon className="h-4 w-4" /> },
  { id: 'salon', label: 'Assigned Salon', icon: <Building2 className="h-4 w-4" /> },
  { id: 'settings', label: 'Account Settings', icon: <Settings className="h-4 w-4" /> },
];

export default function WorkerDashboardPage() {
  const [activeTab, setActiveTab] = useState('overview');
  const [feedback, setFeedback] = useState<{
    type: 'success' | 'error';
    message: string;
  } | null>(null);
  const { user, refreshUser } = useAuth();
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const workerQuery = useQuery({
    queryKey: ['worker-my-salon'],
    queryFn: async () => (await apiClient.workers.getMySalonForWorker()).data,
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
      const msg =
        err instanceof ApiClientError ? err.message : 'Unable to update profile.';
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
      const msg =
        err instanceof ApiClientError ? err.message : 'Unable to update photo.';
      setFeedback({ type: 'error', message: msg });
      toast({ variant: 'error', title: 'Upload Failed', message: msg });
    },
  });

  const worker = workerQuery.data?.worker;
  const salon = workerQuery.data?.salon;

  return (
    <DashboardShell
      allowedRoles={[UserRole.WORKER]}
      title="Stylist & Staff Portal"
      subtitle="Manage your specialization, years of experience, and assigned studio details"
      navItems={NAV_ITEMS}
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
              <div className="grid gap-5 md:grid-cols-3">
                <StatsCard
                  tone="gold"
                  label="Specialization"
                  value={worker?.specialization || 'Stylist'}
                  icon={<Award className="h-5 w-5 text-[#C9A46A]" />}
                  sublabel={`${worker?.experience ?? 0} ${
                    worker?.experience === 1 ? 'year' : 'years'
                  } of professional experience`}
                />

                <StatsCard
                  label="Assigned Studio"
                  value={salon?.name || 'Unassigned'}
                  icon={<Building2 className="h-5 w-5 text-[#C9A46A]" />}
                  sublabel={salon ? `${salon.city}, ${salon.state}` : '—'}
                />

                <StatsCard
                  label="Salon Verification"
                  value={
                    <Badge
                      className={getVerificationBadgeStyle(
                        salon?.verificationStatus || '',
                      )}
                    >
                      {salon?.verificationStatus}
                    </Badge>
                  }
                  icon={<ShieldCheck className="h-5 w-5 text-[#C9A46A]" />}
                  sublabel="Strictly scoped to your assigned salon"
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
                      <div className="absolute inset-0 bg-gradient-to-t from-[#171A23] via-transparent to-transparent" />
                    </div>
                  )}
                  <CardHeader>
                    <div className="flex flex-wrap items-center justify-between gap-4">
                      <div>
                        <CardTitle className="text-2xl">{salon.name}</CardTitle>
                        <CardDescription>{salon.category}</CardDescription>
                      </div>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => setActiveTab('salon')}
                      >
                        View Full Salon Hours
                      </Button>
                    </div>
                  </CardHeader>
                  <CardContent className="space-y-4 text-sm text-[#A5A5AC]">
                    <p>{salon.description}</p>
                    <div className="flex flex-wrap gap-6 border-t border-white/10 pt-4 text-xs text-[#F8F7F4]">
                      <span className="flex items-center gap-1.5">
                        <MapPin className="h-4 w-4 text-[#C9A46A]" />
                        {salon.address}, {salon.city}, {salon.state} {salon.postalCode}
                      </span>
                      <span className="flex items-center gap-1.5">
                        <Phone className="h-4 w-4 text-[#C9A46A]" />
                        {salon.phone}
                      </span>
                    </div>
                  </CardContent>
                </Card>
              )}
            </div>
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
                  <div className="rounded-2xl border border-white/10 bg-[#11131A] p-4">
                    <p className="text-xs uppercase tracking-wider text-[#A5A5AC]">
                      Address
                    </p>
                    <p className="mt-1 font-medium text-[#F8F7F4]">
                      {salon.address}, {salon.city}, {salon.state} {salon.postalCode}
                    </p>
                  </div>
                  <div className="rounded-2xl border border-white/10 bg-[#11131A] p-4">
                    <p className="text-xs uppercase tracking-wider text-[#A5A5AC]">
                      Salon Contact
                    </p>
                    <p className="mt-1 font-medium text-[#F8F7F4]">
                      {salon.email} · {salon.phone}
                    </p>
                  </div>
                </div>

                <div>
                  <h4 className="mb-3 flex items-center gap-2 font-heading text-lg font-semibold text-[#F8F7F4]">
                    <Clock className="h-4 w-4 text-[#C9A46A]" />
                    Weekly Operating Hours
                  </h4>
                  <div className="divide-y divide-white/10 rounded-2xl border border-white/10 bg-[#11131A]">
                    {DAYS_OF_WEEK_ORDER.map((day) => {
                      const row = salon.workingHours?.find((h) => h.dayOfWeek === day);
                      return (
                        <div
                          key={day}
                          className="flex items-center justify-between px-4 py-2.5 text-sm"
                        >
                          <span className="font-medium capitalize text-[#F8F7F4]">
                            {day.toLowerCase()}
                          </span>
                          <span className="text-[#A5A5AC]">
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
                {feedback && (
                  <FeedbackBanner type={feedback.type} message={feedback.message} />
                )}
                <form
                  onSubmit={avatarForm.handleSubmit((v) =>
                    updateAvatarMutation.mutate(v),
                  )}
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
                <div className="rounded-2xl border border-white/10 bg-[#11131A] p-4 text-sm">
                  <p className="font-medium text-[#F8F7F4]">
                    Worker Email: {user?.email}
                  </p>
                  <p className="mt-1 text-xs text-[#A5A5AC]">
                    Your account was provisioned by {salon?.name}. Contact your salon owner to modify salon assignments.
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
