'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import {
  UpdateProfileInput,
  updateProfileSchema,
  UserRole,
} from '@stylehub/shared';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  Activity,
  CalendarClock,
  Heart,
  LayoutDashboard,
  Loader2,
  MapPin,
  Settings,
  ShieldCheck,
  Sparkles,
  User as UserIcon,
} from 'lucide-react';
import Link from 'next/link';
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
import { FeedbackBanner } from '@/components/ui/toast-banner';
import { apiClient, ApiClientError } from '@/lib/api-client';
import { formatDate } from '@/lib/utils';
import { useAuth } from '@/providers/auth-provider';
import { useToast } from '@/providers/toast-provider';

const NAV_ITEMS: SidebarNavItem[] = [
  { id: 'overview', label: 'Overview', icon: <LayoutDashboard className="h-4 w-4" /> },
  { id: 'profile', label: 'Profile & Location', icon: <UserIcon className="h-4 w-4" /> },
  { id: 'settings', label: 'Account Settings', icon: <Settings className="h-4 w-4" /> },
];

export default function CustomerDashboardPage() {
  const [activeTab, setActiveTab] = useState('overview');
  const [feedback, setFeedback] = useState<{
    type: 'success' | 'error';
    message: string;
  } | null>(null);
  const { refreshUser } = useAuth();
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const profileQuery = useQuery({
    queryKey: ['user-profile'],
    queryFn: async () => (await apiClient.users.getProfile()).data,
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
      const msg =
        err instanceof ApiClientError ? err.message : 'Failed to update profile.';
      setFeedback({ type: 'error', message: msg });
      toast({ variant: 'error', title: 'Update Failed', message: msg });
    },
  });

  const profile = profileQuery.data;
  const hasAddress = Boolean(
    profile?.customerProfile?.address && profile?.customerProfile?.city,
  );

  return (
    <DashboardShell
      allowedRoles={[UserRole.CUSTOMER]}
      title="Customer Workspace"
      subtitle="Manage your personal profile, saved location, and hospitality previews"
      navItems={NAV_ITEMS}
      activeTab={activeTab}
      onTabChange={(tab) => {
        setFeedback(null);
        setActiveTab(tab);
      }}
    >
      {profileQuery.isLoading ? (
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          <Skeleton className="h-36" />
          <Skeleton className="h-36" />
          <Skeleton className="h-36" />
        </div>
      ) : (
        <PageTransition>
          {activeTab === 'overview' && (
            <div className="space-y-8">
              {/* Welcome Hero Strip */}
              <div className="flex flex-col justify-between gap-5 rounded-3xl border border-[#C9A46A]/25 bg-gradient-to-r from-[#171A23] via-[#14161F] to-[#11131A] p-6 sm:flex-row sm:items-center sm:p-8">
                <div className="space-y-2">
                  <Badge variant="bronze">Member Concierge</Badge>
                  <h2 className="font-heading text-2xl font-semibold text-[#F8F7F4] sm:text-3xl">
                    Welcome back,{' '}
                    <span className="font-serif italic font-medium text-[#E8D4B0]">
                      {profile?.name}
                    </span>
                  </h2>
                  <p className="max-w-xl text-sm text-[#A5A5AC]">
                    Keep your location details ready for personalized nearby salon recommendations and live chair booking in Phase 2.
                  </p>
                </div>
                <div className="flex flex-wrap gap-3">
                  <Button variant="outline" onClick={() => setActiveTab('profile')}>
                    Edit Saved Location
                  </Button>
                  <Link href="/#ai-studio">
                    <Button>Open AI Studio</Button>
                  </Link>
                </div>
              </div>

              {/* Summary Cards */}
              <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
                <StatsCard
                  tone="emerald"
                  label="Account Status"
                  value={profile?.isActive ? 'Active Member' : 'Inactive'}
                  icon={<ShieldCheck className="h-5 w-5 text-emerald-400" />}
                  sublabel={`Member since ${formatDate(profile?.createdAt)}`}
                />

                <StatsCard
                  tone="gold"
                  label="Saved Location"
                  value={
                    hasAddress
                      ? `${profile?.customerProfile?.city}, ${profile?.customerProfile?.state}`
                      : 'Not Set Yet'
                  }
                  icon={<MapPin className="h-5 w-5 text-[#C9A46A]" />}
                  sublabel={
                    <button
                      type="button"
                      onClick={() => setActiveTab('profile')}
                      className="font-semibold text-[#E8D4B0] hover:underline"
                    >
                      {hasAddress
                        ? 'Update saved address'
                        : 'Add your address for Phase 2 discovery'}
                    </button>
                  }
                />

                <StatsCard
                  label="Platform Phase"
                  value="Phase 1 Ready"
                  icon={<Sparkles className="h-5 w-5 text-[#C9A46A]" />}
                  sublabel="Profile & preferences active. Live booking launches next."
                />
              </div>

              {/* Appointments & Favorite Salons Placeholders + Recent Activity */}
              <div className="grid gap-6 lg:grid-cols-12">
                <Card className="border-dashed border-white/15 bg-[#11131A] lg:col-span-4">
                  <CardHeader>
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-[#C9A46A]/30 bg-[#171A23] text-[#C9A46A]">
                        <CalendarClock className="h-5 w-5" />
                      </div>
                      <Badge variant="bronze">Phase 2 Preview</Badge>
                    </div>
                    <CardTitle className="pt-2">Upcoming Appointments</CardTitle>
                    <CardDescription>Real-time studio scheduling</CardDescription>
                  </CardHeader>
                  <CardContent>
                    <div className="rounded-2xl border border-white/10 bg-[#171A23] p-5 text-center">
                      <p className="font-medium text-[#F8F7F4]">
                        No Upcoming Appointments
                      </p>
                      <p className="mt-1.5 text-xs leading-relaxed text-[#A5A5AC]">
                        Live appointment scheduling activates in Phase 2 once verified salons publish service menus.
                      </p>
                    </div>
                  </CardContent>
                </Card>

                <Card className="border-dashed border-white/15 bg-[#11131A] lg:col-span-4">
                  <CardHeader>
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-[#C9A46A]/30 bg-[#171A23] text-[#C9A46A]">
                        <Heart className="h-5 w-5" />
                      </div>
                      <Badge variant="bronze">Phase 2 Preview</Badge>
                    </div>
                    <CardTitle className="pt-2">Favorite Salons</CardTitle>
                    <CardDescription>Curated personal shortlist</CardDescription>
                  </CardHeader>
                  <CardContent>
                    <div className="rounded-2xl border border-white/10 bg-[#171A23] p-5 text-center">
                      <p className="font-medium text-[#F8F7F4]">
                        Saved Studios Coming Soon
                      </p>
                      <p className="mt-1.5 text-xs leading-relaxed text-[#A5A5AC]">
                        Save your address now so you receive tailored nearby salon matches as Phase 2 launches.
                      </p>
                    </div>
                  </CardContent>
                </Card>

                <Card className="lg:col-span-4">
                  <CardHeader>
                    <div className="flex items-center gap-2">
                      <Activity className="h-4 w-4 text-[#C9A46A]" />
                      <CardTitle>Recent Activity</CardTitle>
                    </div>
                    <CardDescription>Account &amp; profile milestones</CardDescription>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-3 text-xs">
                      <div className="flex items-start justify-between rounded-xl border border-white/10 bg-[#11131A] p-3">
                        <div>
                          <p className="font-medium text-[#F8F7F4]">Account Activated</p>
                          <p className="text-[#A5A5AC]">Customer role verified</p>
                        </div>
                        <span className="text-[#E8D4B0]">
                          {formatDate(profile?.createdAt)}
                        </span>
                      </div>
                      <div className="flex items-start justify-between rounded-xl border border-white/10 bg-[#11131A] p-3">
                        <div>
                          <p className="font-medium text-[#F8F7F4]">Profile Updated</p>
                          <p className="text-[#A5A5AC]">
                            {hasAddress ? 'Location coordinates saved' : 'Awaiting saved address'}
                          </p>
                        </div>
                        <span className="text-[#E8D4B0]">
                          {formatDate(profile?.updatedAt)}
                        </span>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              </div>
            </div>
          )}

          {activeTab === 'profile' && (
            <Card>
              <CardHeader>
                <CardTitle>Personal Information &amp; Saved Location</CardTitle>
                <CardDescription>
                  Keep your contact details, avatar, and address up to date.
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
                        <p className="text-xs text-rose-400">{errors.name.message}</p>
                      )}
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="phone">Phone Number</Label>
                      <Input id="phone" {...register('phone')} />
                      {errors.phone && (
                        <p className="text-xs text-rose-400">{errors.phone.message}</p>
                      )}
                    </div>
                  </div>

                  <div className="border-t border-white/10 pt-5">
                    <h4 className="mb-4 font-heading text-lg font-semibold text-[#F8F7F4]">
                      Saved Address &amp; Location
                    </h4>
                    <div className="grid gap-5 sm:grid-cols-2">
                      <div className="space-y-2 sm:col-span-2">
                        <Label htmlFor="address">Street Address</Label>
                        <Input
                          id="address"
                          placeholder="742 Madison Avenue, Apt 4B"
                          {...register('address')}
                        />
                      </div>

                      <div className="space-y-2">
                        <Label htmlFor="city">City</Label>
                        <Input id="city" placeholder="New York" {...register('city')} />
                      </div>

                      <div className="space-y-2">
                        <Label htmlFor="state">State / Province</Label>
                        <Input id="state" placeholder="NY" {...register('state')} />
                      </div>

                      <div className="space-y-2">
                        <Label htmlFor="postalCode">Postal Code</Label>
                        <Input
                          id="postalCode"
                          placeholder="10065"
                          {...register('postalCode')}
                        />
                      </div>
                    </div>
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

          {activeTab === 'settings' && (
            <Card>
              <CardHeader>
                <CardTitle>Account Settings</CardTitle>
                <CardDescription>
                  Security and account status overview for your StyleHub customer profile.
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4 text-sm">
                <div className="flex flex-col justify-between gap-2 rounded-2xl border border-white/10 bg-[#11131A] p-4 sm:flex-row sm:items-center">
                  <div>
                    <p className="font-medium text-[#F8F7F4]">Registered Email</p>
                    <p className="text-[#A5A5AC]">{profile?.email}</p>
                  </div>
                  <Badge variant="outline">Verified Format</Badge>
                </div>
                <div className="flex flex-col justify-between gap-2 rounded-2xl border border-white/10 bg-[#11131A] p-4 sm:flex-row sm:items-center">
                  <div>
                    <p className="font-medium text-[#F8F7F4]">Account Role</p>
                    <p className="text-[#A5A5AC]">
                      Customer (Standard Hospitality Access)
                    </p>
                  </div>
                  <Badge variant="bronze">CUSTOMER</Badge>
                </div>
              </CardContent>
            </Card>
          )}
        </PageTransition>
      )}
    </DashboardShell>
  );
}
