'use client';
import { Support } from '@/components/dashboard/Support';

import { SalonDto, UserRole, VerificationStatus } from '@stylehub/shared';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  Activity,
  Ban,
  BarChart3,
  Building2,
  CheckCircle2,
  Clock,
  Eye,
  LayoutDashboard,
  Search,
  ShieldCheck,
  Users,
  XCircle,
} from 'lucide-react';
import { useState } from 'react';
import { PageTransition } from '@/components/animations/PageTransition';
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
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Skeleton } from '@/components/ui/skeleton';
import { Textarea } from '@/components/ui/textarea';
import { FeedbackBanner } from '@/components/ui/toast-banner';
import { apiClient, ApiClientError } from '@/lib/api-client';
import { formatDate, formatRoleLabel, getVerificationBadgeStyle } from '@/lib/utils';
import { useToast } from '@/providers/toast-provider';

function BusinessPanel() {
  const cache = useQueryClient();
  const q = useQuery({
    queryKey: ['admin-business'],
    queryFn: async () => (await apiClient.business()).data,
  });
  const m = useMutation({
    mutationFn: apiClient.disableCampaign,
    onSuccess: () =>
      Promise.all(
        ['admin-business', 'offers'].map((k) => cache.invalidateQueries({ queryKey: [k] })),
      ),
  });
  if (q.isError) return <Button onClick={() => q.refetch()}>Retry metrics</Button>;
  if (!q.data) return <Skeleton className="h-48" />;
  return (
    <div className="space-y-5">
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-3">
        {Object.entries(q.data.metrics).map(([k, v]) => (
          <StatsCard key={k} label={k} value={v} icon={<Activity />} />
        ))}
      </div>
      <Card>
        <CardHeader>
          <CardTitle>Campaigns</CardTitle>
        </CardHeader>
        <CardContent>
          {m.isError && <p role="alert">{m.error.message}</p>}
          {!q.data.campaigns.length
            ? 'No campaigns.'
            : q.data.campaigns.map((c) => (
                <div
                  className="flex flex-wrap justify-between gap-2 border-b border-line py-3"
                  key={c.id}
                >
                  {c.salon.name} | {c.code} | {c._count.uses} uses
                  {c.active ? (
                    <Button
                      disabled={m.isPending}
                      onClick={() => {
                        if (window.confirm('Disable this campaign?')) m.mutate(c.id);
                      }}
                    >
                      Disable
                    </Button>
                  ) : (
                    'Disabled'
                  )}
                </div>
              ))}
        </CardContent>
      </Card>
      <Card>
        <CardHeader>
          <CardTitle>Recent admin actions</CardTitle>
        </CardHeader>
        <CardContent>
          {q.data.activity.map((a) => (
            <p key={a.id}>
              {new Date(a.createdAt).toLocaleString()} | {a.description}
            </p>
          ))}
        </CardContent>
      </Card>
    </div>
  );
}
export default function AdminDashboardPage() {
  const [activeTab, setActiveTab] = useState('overview');
  const [salonStatusFilter, setSalonStatusFilter] = useState<VerificationStatus | ''>('');
  const [salonSearch, setSalonSearch] = useState('');
  const [salonPage, setSalonPage] = useState(1);

  const [userRoleFilter, setUserRoleFilter] = useState<UserRole | ''>('');
  const [userSearch, setUserSearch] = useState('');
  const [userPage, setUserPage] = useState(1);

  const [inspectSalon, setInspectSalon] = useState<SalonDto | null>(null);
  const [rejectTarget, setRejectTarget] = useState<SalonDto | null>(null);
  const [rejectReason, setRejectReason] = useState('');
  const [feedback, setFeedback] = useState<{
    type: 'success' | 'error';
    message: string;
  } | null>(null);

  const { toast } = useToast();
  const queryClient = useQueryClient();

  const dashboardQuery = useQuery({
    queryKey: ['admin-dashboard'],
    queryFn: async () => (await apiClient.admin.getDashboard()).data,
  });

  const salonsQuery = useQuery({
    queryKey: ['admin-salons', salonStatusFilter, salonSearch, salonPage],
    queryFn: () =>
      apiClient.admin.getSalons({
        status: salonStatusFilter,
        search: salonSearch || undefined,
        page: salonPage,
        limit: 10,
      }),
  });

  const usersQuery = useQuery({
    queryKey: ['admin-users', userRoleFilter, userSearch, userPage],
    queryFn: () =>
      apiClient.admin.getUsers({
        role: userRoleFilter,
        search: userSearch || undefined,
        page: userPage,
        limit: 10,
      }),
  });

  const refreshAdminQueries = async () => {
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: ['admin-dashboard'] }),
      queryClient.invalidateQueries({ queryKey: ['admin-salons'] }),
      queryClient.invalidateQueries({ queryKey: ['admin-users'] }),
    ]);
  };

  const approveMutation = useMutation({
    mutationFn: (id: string) => apiClient.admin.approveSalon(id),
    onSuccess: async (res) => {
      const msg = res.message || 'Salon approved.';
      setFeedback({ type: 'success', message: msg });
      toast({ variant: 'success', title: 'Salon Approved', message: msg });
      await refreshAdminQueries();
    },
    onError: (err) => {
      const msg = err instanceof ApiClientError ? err.message : 'Approval failed.';
      setFeedback({ type: 'error', message: msg });
      toast({ variant: 'error', title: 'Approval Failed', message: msg });
    },
  });

  const rejectMutation = useMutation({
    mutationFn: ({ id, reason }: { id: string; reason: string }) =>
      apiClient.admin.rejectSalon(id, reason),
    onSuccess: async (res) => {
      setRejectTarget(null);
      setRejectReason('');
      const msg = res.message || 'Salon rejected.';
      setFeedback({ type: 'success', message: msg });
      toast({ variant: 'info', title: 'Salon Rejected', message: msg });
      await refreshAdminQueries();
    },
    onError: (err) => {
      const msg = err instanceof ApiClientError ? err.message : 'Rejection failed.';
      setFeedback({ type: 'error', message: msg });
      toast({ variant: 'error', title: 'Rejection Failed', message: msg });
    },
  });

  const suspendMutation = useMutation({
    mutationFn: (id: string) => apiClient.admin.suspendSalon(id),
    onSuccess: async (res) => {
      const msg = res.message || 'Salon suspended.';
      setFeedback({ type: 'success', message: msg });
      toast({ variant: 'info', title: 'Salon Suspended', message: msg });
      await refreshAdminQueries();
    },
    onError: (err) => {
      const msg = err instanceof ApiClientError ? err.message : 'Suspension failed.';
      setFeedback({ type: 'error', message: msg });
      toast({ variant: 'error', title: 'Action Failed', message: msg });
    },
  });

  const toggleUserMutation = useMutation({
    mutationFn: ({ id, isActive }: { id: string; isActive: boolean }) =>
      apiClient.admin.toggleUserStatus(id, isActive),
    onSuccess: async (res) => {
      const msg = res.message || 'User status updated.';
      setFeedback({ type: 'success', message: msg });
      toast({ variant: 'success', title: 'User Updated', message: msg });
      await refreshAdminQueries();
    },
    onError: (err) => {
      const msg = err instanceof ApiClientError ? err.message : 'Action failed.';
      setFeedback({ type: 'error', message: msg });
      toast({ variant: 'error', title: 'Action Failed', message: msg });
    },
  });

  const stats = dashboardQuery.data?.stats;

  const navItems: SidebarNavItem[] = [
    { id: 'business', label: 'Business activity', icon: <Activity className="h-4 w-4" /> },
    { id: 'support', label: 'Support', icon: <ShieldCheck className="h-4 w-4" /> },
    {
      id: 'overview',
      label: 'Platform Overview',
      icon: <LayoutDashboard className="h-4 w-4" />,
    },
    {
      id: 'salons',
      label: 'Salon Verifications',
      icon: <Building2 className="h-4 w-4" />,
      badge: stats?.pendingSalons ?? 0,
    },
    {
      id: 'users',
      label: 'User Management',
      icon: <Users className="h-4 w-4" />,
      badge: stats?.totalUsers ?? 0,
    },
  ];

  const totalSalonsSafe = Math.max(stats?.totalSalons ?? 0, 1);
  const salonBreakdown = [
    {
      label: 'Approved',
      count: stats?.approvedSalons ?? 0,
      color: 'bg-emerald-400',
    },
    {
      label: 'Pending',
      count: stats?.pendingSalons ?? 0,
      color: 'bg-amber-400',
    },
    {
      label: 'Rejected',
      count: stats?.rejectedSalons ?? 0,
      color: 'bg-rose-400',
    },
    {
      label: 'Suspended',
      count: stats?.suspendedSalons ?? 0,
      color: 'bg-zinc-400',
    },
  ];

  const totalUsersSafe = Math.max(stats?.totalUsers ?? 0, 1);
  const userBreakdown = [
    {
      label: 'Customers',
      count: stats?.totalCustomers ?? 0,
      color: 'bg-[#C9A46A]',
    },
    {
      label: 'Salon Owners',
      count: stats?.totalOwners ?? 0,
      color: 'bg-[#E8D4B0]',
    },
    {
      label: 'Stylists / Workers',
      count: stats?.totalWorkers ?? 0,
      color: 'bg-sky-400',
    },
  ];

  return (
    <DashboardShell
      allowedRoles={[UserRole.ADMIN]}
      title="Platform Governance"
      subtitle="Oversee salon verification requests, registered accounts, and admin audit activity"
      navItems={navItems}
      activeTab={activeTab}
      onTabChange={(tab) => {
        setFeedback(null);
        setActiveTab(tab);
      }}
    >
      {feedback && (
        <FeedbackBanner type={feedback.type} message={feedback.message} className="mb-6" />
      )}

      <PageTransition>
        {activeTab === 'business' && <BusinessPanel />}
        {activeTab === 'support' && <Support />}
        {activeTab === 'overview' && (
          <div className="space-y-8">
            {dashboardQuery.isLoading ? (
              <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-5">
                <Skeleton className="h-32" />
                <Skeleton className="h-32" />
                <Skeleton className="h-32" />
                <Skeleton className="h-32" />
                <Skeleton className="h-32" />
              </div>
            ) : (
              <>
                <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-5">
                  <StatsCard
                    label="Total Users"
                    value={stats?.totalUsers ?? 0}
                    icon={<Users className="h-5 w-5" />}
                    sublabel={`${stats?.totalCustomers ?? 0} customers · ${
                      stats?.totalWorkers ?? 0
                    } workers`}
                  />

                  <StatsCard
                    label="Salon Owners"
                    value={stats?.totalOwners ?? 0}
                    icon={<Building2 className="h-5 w-5" />}
                    sublabel="Registered studio owners"
                  />

                  <StatsCard
                    tone="gold"
                    label="Registered Salons"
                    value={stats?.totalSalons ?? 0}
                    icon={<ShieldCheck className="h-5 w-5" />}
                    sublabel="Across all verification states"
                  />

                  <StatsCard
                    tone="amber"
                    label="Pending Approvals"
                    value={stats?.pendingSalons ?? 0}
                    icon={<Clock className="h-5 w-5 text-amber-600 dark:text-amber-300" />}
                    sublabel={
                      <button
                        type="button"
                        onClick={() => {
                          setSalonStatusFilter(VerificationStatus.PENDING);
                          setActiveTab('salons');
                        }}
                        className="font-semibold text-amber-700 dark:text-amber-300 hover:underline"
                      >
                        Review queue &rarr;
                      </button>
                    }
                  />

                  <StatsCard
                    tone="emerald"
                    label="Approved Salons"
                    value={stats?.approvedSalons ?? 0}
                    icon={
                      <CheckCircle2 className="h-5 w-5 text-emerald-600 dark:text-emerald-300" />
                    }
                    sublabel="Ready for public listing"
                  />
                </div>

                {/* Clean Analytics Charts */}
                <div className="grid gap-6 lg:grid-cols-2">
                  <Card>
                    <CardHeader>
                      <CardTitle className="flex items-center gap-2">
                        <BarChart3 className="h-4 w-4 text-champagne" />
                        Salon Verification Distribution
                      </CardTitle>
                      <CardDescription>Live proportion across verification states</CardDescription>
                    </CardHeader>
                    <CardContent className="space-y-4">
                      {salonBreakdown.map((item) => {
                        const pct = Math.round((item.count / totalSalonsSafe) * 100);
                        return (
                          <div key={item.label} className="space-y-1.5 text-xs">
                            <div className="flex items-center justify-between">
                              <span className="font-medium text-ink">{item.label}</span>
                              <span className="text-ink-muted">
                                {item.count} ({pct}%)
                              </span>
                            </div>
                            <div className="h-2 overflow-hidden rounded-full bg-subtle">
                              <div
                                className={`h-full w-full origin-left transform-gpu rounded-full ${item.color} transition-transform duration-300`}
                                style={{ transform: `scaleX(${pct / 100})` }}
                              />
                            </div>
                          </div>
                        );
                      })}
                    </CardContent>
                  </Card>

                  <Card>
                    <CardHeader>
                      <CardTitle className="flex items-center gap-2">
                        <Users className="h-4 w-4 text-champagne" />
                        Platform Role Composition
                      </CardTitle>
                      <CardDescription>Distribution of active member roles</CardDescription>
                    </CardHeader>
                    <CardContent className="space-y-4">
                      {userBreakdown.map((item) => {
                        const pct = Math.round((item.count / totalUsersSafe) * 100);
                        return (
                          <div key={item.label} className="space-y-1.5 text-xs">
                            <div className="flex items-center justify-between">
                              <span className="font-medium text-ink">{item.label}</span>
                              <span className="text-ink-muted">
                                {item.count} ({pct}%)
                              </span>
                            </div>
                            <div className="h-2 overflow-hidden rounded-full bg-subtle">
                              <div
                                className={`h-full w-full origin-left transform-gpu rounded-full ${item.color} transition-transform duration-300`}
                                style={{ transform: `scaleX(${pct / 100})` }}
                              />
                            </div>
                          </div>
                        );
                      })}
                    </CardContent>
                  </Card>
                </div>

                {/* Recent Registrations & Admin Activity */}
                <div className="grid gap-6 lg:grid-cols-2">
                  <Card>
                    <CardHeader>
                      <CardTitle>Recent Registrations</CardTitle>
                      <CardDescription>Newest accounts across all platform roles</CardDescription>
                    </CardHeader>
                    <CardContent>
                      <div className="divide-y divide-line">
                        {dashboardQuery.data?.recentUsers.map((u) => (
                          <div
                            key={u.id}
                            className="flex items-center justify-between py-3 text-sm"
                          >
                            <div>
                              <p className="font-medium text-ink">{u.name}</p>
                              <p className="text-xs text-ink-muted">{u.email}</p>
                            </div>
                            <div className="text-right">
                              <Badge variant="outline">{formatRoleLabel(u.role)}</Badge>
                              <p className="mt-1 text-[11px] text-ink-muted">
                                {formatDate(u.createdAt)}
                              </p>
                            </div>
                          </div>
                        ))}
                      </div>
                    </CardContent>
                  </Card>

                  <Card>
                    <CardHeader>
                      <CardTitle className="flex items-center gap-2">
                        <Activity className="h-4 w-4 text-champagne" />
                        Admin Audit Trail
                      </CardTitle>
                      <CardDescription>
                        Logged verification &amp; moderation decisions
                      </CardDescription>
                    </CardHeader>
                    <CardContent>
                      {dashboardQuery.data?.recentActivity.length === 0 ? (
                        <p className="py-6 text-center text-sm text-ink-muted">
                          No administrative actions recorded yet.
                        </p>
                      ) : (
                        <div className="divide-y divide-line">
                          {dashboardQuery.data?.recentActivity.map((act) => (
                            <div key={act.id} className="space-y-1.5 py-3 text-sm">
                              <div className="flex items-center justify-between">
                                <Badge variant="bronze">{act.action}</Badge>
                                <span className="text-[11px] text-ink-muted">
                                  {formatDate(act.createdAt)}
                                </span>
                              </div>
                              <p className="text-xs text-ink-muted">{act.description}</p>
                            </div>
                          ))}
                        </div>
                      )}
                    </CardContent>
                  </Card>
                </div>
              </>
            )}
          </div>
        )}

        {activeTab === 'salons' && (
          <Card>
            <CardHeader>
              <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
                <div>
                  <CardTitle>Salon Verification Management</CardTitle>
                  <CardDescription>
                    Approve, reject with feedback, or suspend registered salon accounts.
                  </CardDescription>
                </div>
                <div className="flex flex-wrap gap-3">
                  <div className="relative">
                    <Search className="absolute left-3 top-3.5 h-4 w-4 text-ink-muted" />
                    <Input
                      placeholder="Search salon, city, owner..."
                      className="w-56 pl-9"
                      value={salonSearch}
                      onChange={(e) => {
                        setSalonSearch(e.target.value);
                        setSalonPage(1);
                      }}
                    />
                  </div>
                  <select
                    value={salonStatusFilter}
                    onChange={(e) => {
                      setSalonStatusFilter(e.target.value as VerificationStatus | '');
                      setSalonPage(1);
                    }}
                    className="h-11 rounded-xl border border-line bg-surface px-3 text-sm text-ink focus:border-champagne focus:outline-none"
                  >
                    <option value="">All Statuses</option>
                    <option value={VerificationStatus.PENDING}>Pending</option>
                    <option value={VerificationStatus.APPROVED}>Approved</option>
                    <option value={VerificationStatus.REJECTED}>Rejected</option>
                    <option value={VerificationStatus.SUSPENDED}>Suspended</option>
                  </select>
                </div>
              </div>
            </CardHeader>
            <CardContent>
              {salonsQuery.isLoading ? (
                <Skeleton className="h-64 w-full" />
              ) : !salonsQuery.data?.data?.length ? (
                <div className="py-12 text-center text-sm text-ink-muted">
                  No salons match your current filter.
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-sm">
                    <thead>
                      <tr className="border-b border-line text-xs uppercase tracking-wider text-ink-muted">
                        <th className="py-3 pr-4">Salon</th>
                        <th className="py-3 pr-4">Owner</th>
                        <th className="py-3 pr-4">Location</th>
                        <th className="py-3 pr-4">Status</th>
                        <th className="py-3 text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-line">
                      {salonsQuery.data.data.map((salon) => (
                        <tr key={salon.id} className="transition-colors hover:bg-elevated/60">
                          <td className="py-4 pr-4">
                            <p className="font-semibold text-ink">{salon.name}</p>
                            <p className="text-xs text-ink-muted">{salon.category}</p>
                          </td>
                          <td className="py-4 pr-4">
                            <p className="text-ink">{salon.owner?.name}</p>
                            <p className="text-xs text-ink-muted">{salon.email}</p>
                          </td>
                          <td className="py-4 pr-4 text-xs text-ink-muted">
                            {salon.city}, {salon.state}
                          </td>
                          <td className="py-4 pr-4">
                            <Badge className={getVerificationBadgeStyle(salon.verificationStatus)}>
                              {salon.verificationStatus}
                            </Badge>
                          </td>
                          <td className="py-4 text-right">
                            <div className="flex flex-wrap justify-end gap-2">
                              <Button
                                size="sm"
                                variant="ghost"
                                onClick={() => setInspectSalon(salon)}
                              >
                                <Eye className="h-3.5 w-3.5" />
                                Inspect
                              </Button>
                              {salon.verificationStatus !== VerificationStatus.APPROVED && (
                                <Button
                                  size="sm"
                                  disabled={approveMutation.isPending}
                                  onClick={() => approveMutation.mutate(salon.id)}
                                >
                                  <CheckCircle2 className="h-3.5 w-3.5" />
                                  Approve
                                </Button>
                              )}
                              {salon.verificationStatus !== VerificationStatus.REJECTED && (
                                <Button
                                  size="sm"
                                  variant="outline"
                                  onClick={() => setRejectTarget(salon)}
                                >
                                  <XCircle className="h-3.5 w-3.5 text-rose-400" />
                                  Reject
                                </Button>
                              )}
                              {salon.verificationStatus !== VerificationStatus.SUSPENDED && (
                                <Button
                                  size="sm"
                                  variant="destructive"
                                  disabled={suspendMutation.isPending}
                                  onClick={() => suspendMutation.mutate(salon.id)}
                                >
                                  <Ban className="h-3.5 w-3.5" />
                                  Suspend
                                </Button>
                              )}
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}

              {salonsQuery.data?.meta && salonsQuery.data.meta.totalPages > 1 && (
                <div className="mt-5 flex items-center justify-between border-t border-line pt-4 text-xs text-ink-muted">
                  <span>
                    Page {salonsQuery.data.meta.page} of {salonsQuery.data.meta.totalPages}
                  </span>
                  <div className="flex gap-2">
                    <Button
                      size="sm"
                      variant="outline"
                      disabled={salonPage <= 1}
                      onClick={() => setSalonPage((p) => p - 1)}
                    >
                      Previous
                    </Button>
                    <Button
                      size="sm"
                      variant="outline"
                      disabled={salonPage >= salonsQuery.data.meta.totalPages}
                      onClick={() => setSalonPage((p) => p + 1)}
                    >
                      Next
                    </Button>
                  </div>
                </div>
              )}
            </CardContent>
          </Card>
        )}

        {activeTab === 'users' && (
          <Card>
            <CardHeader>
              <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
                <div>
                  <CardTitle>User Management</CardTitle>
                  <CardDescription>
                    View and manage Customers, Salon Owners, Stylists, and Administrators.
                  </CardDescription>
                </div>
                <div className="flex flex-wrap gap-3">
                  <div className="relative">
                    <Search className="absolute left-3 top-3.5 h-4 w-4 text-ink-muted" />
                    <Input
                      placeholder="Search name or email..."
                      className="w-56 pl-9"
                      value={userSearch}
                      onChange={(e) => {
                        setUserSearch(e.target.value);
                        setUserPage(1);
                      }}
                    />
                  </div>
                  <select
                    value={userRoleFilter}
                    onChange={(e) => {
                      setUserRoleFilter(e.target.value as UserRole | '');
                      setUserPage(1);
                    }}
                    className="h-11 rounded-xl border border-line bg-surface px-3 text-sm text-ink focus:border-champagne focus:outline-none"
                  >
                    <option value="">All Roles</option>
                    <option value={UserRole.CUSTOMER}>Customers</option>
                    <option value={UserRole.SALON_OWNER}>Salon Owners</option>
                    <option value={UserRole.WORKER}>Workers</option>
                    <option value={UserRole.ADMIN}>Admins</option>
                  </select>
                </div>
              </div>
            </CardHeader>
            <CardContent>
              {usersQuery.isLoading ? (
                <Skeleton className="h-64 w-full" />
              ) : !usersQuery.data?.data?.length ? (
                <div className="py-12 text-center text-sm text-ink-muted">No users found.</div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-sm">
                    <thead>
                      <tr className="border-b border-line text-xs uppercase tracking-wider text-ink-muted">
                        <th className="py-3 pr-4">User</th>
                        <th className="py-3 pr-4">Role</th>
                        <th className="py-3 pr-4">Joined</th>
                        <th className="py-3 pr-4">Status</th>
                        <th className="py-3 text-right">Action</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-line">
                      {usersQuery.data.data.map((u) => (
                        <tr key={u.id} className="transition-colors hover:bg-elevated/60">
                          <td className="py-4 pr-4">
                            <p className="font-semibold text-ink">{u.name}</p>
                            <p className="text-xs text-ink-muted">{u.email}</p>
                          </td>
                          <td className="py-4 pr-4">
                            <Badge variant="outline">{formatRoleLabel(u.role)}</Badge>
                          </td>
                          <td className="py-4 pr-4 text-xs text-ink-muted">
                            {formatDate(u.createdAt)}
                          </td>
                          <td className="py-4 pr-4">
                            <Badge
                              className={
                                u.isActive
                                  ? 'border-emerald-500/30 bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                                  : 'border-zinc-500/30 bg-zinc-500/15 text-zinc-700 dark:text-zinc-300'
                              }
                            >
                              {u.isActive ? 'Active' : 'Deactivated'}
                            </Badge>
                          </td>
                          <td className="py-4 text-right">
                            {u.role !== UserRole.ADMIN && (
                              <Button
                                size="sm"
                                variant="outline"
                                disabled={toggleUserMutation.isPending}
                                onClick={() =>
                                  toggleUserMutation.mutate({
                                    id: u.id,
                                    isActive: !u.isActive,
                                  })
                                }
                              >
                                {u.isActive ? 'Deactivate' : 'Activate'}
                              </Button>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}

              {usersQuery.data?.meta && usersQuery.data.meta.totalPages > 1 && (
                <div className="mt-5 flex items-center justify-between border-t border-line pt-4 text-xs text-ink-muted">
                  <span>
                    Page {usersQuery.data.meta.page} of {usersQuery.data.meta.totalPages}
                  </span>
                  <div className="flex gap-2">
                    <Button
                      size="sm"
                      variant="outline"
                      disabled={userPage <= 1}
                      onClick={() => setUserPage((p) => p - 1)}
                    >
                      Previous
                    </Button>
                    <Button
                      size="sm"
                      variant="outline"
                      disabled={userPage >= usersQuery.data.meta.totalPages}
                      onClick={() => setUserPage((p) => p + 1)}
                    >
                      Next
                    </Button>
                  </div>
                </div>
              )}
            </CardContent>
          </Card>
        )}
      </PageTransition>

      {/* Inspect Salon Modal */}
      <Dialog open={Boolean(inspectSalon)} onOpenChange={(o) => !o && setInspectSalon(null)}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>{inspectSalon?.name}</DialogTitle>
            <DialogDescription>
              {inspectSalon?.category} · Owned by {inspectSalon?.owner?.name} (
              {inspectSalon?.owner?.email})
            </DialogDescription>
          </DialogHeader>
          {inspectSalon && (
            <div className="space-y-4 text-sm">
              {inspectSalon.coverImage && (
                <img
                  src={inspectSalon.coverImage}
                  alt={inspectSalon.name}
                  className="h-44 w-full rounded-xl object-cover"
                />
              )}
              <p className="text-ink-muted">{inspectSalon.description}</p>
              <div className="grid gap-3 rounded-2xl border border-line bg-elevated p-4 sm:grid-cols-2">
                <div>
                  <p className="text-xs text-ink-muted">Address</p>
                  <p className="font-medium text-ink">
                    {inspectSalon.address}, {inspectSalon.city}, {inspectSalon.state}{' '}
                    {inspectSalon.postalCode}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-ink-muted">Contact</p>
                  <p className="font-medium text-ink">
                    {inspectSalon.email} · {inspectSalon.phone}
                  </p>
                </div>
              </div>
              {inspectSalon.rejectionReason && (
                <FeedbackBanner
                  type="error"
                  message={`Previous note: ${inspectSalon.rejectionReason}`}
                />
              )}
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* Reject Reason Modal */}
      <Dialog
        open={Boolean(rejectTarget)}
        onOpenChange={(o) => {
          if (!o) {
            setRejectTarget(null);
            setRejectReason('');
          }
        }}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Reject Salon Registration</DialogTitle>
            <DialogDescription>
              Provide a clear reason for rejecting &ldquo;{rejectTarget?.name}&rdquo;. The salon
              owner will see this message on their dashboard.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="reject-reason">Rejection Reason (min 10 chars)</Label>
              <Textarea
                id="reject-reason"
                placeholder="e.g., Please provide a valid street address and clearer studio storefront cover photo."
                value={rejectReason}
                onChange={(e) => setRejectReason(e.target.value)}
              />
            </div>
            <div className="flex justify-end gap-2">
              <Button variant="outline" onClick={() => setRejectTarget(null)}>
                Cancel
              </Button>
              <Button
                variant="destructive"
                disabled={rejectReason.trim().length < 10 || rejectMutation.isPending}
                onClick={() =>
                  rejectTarget &&
                  rejectMutation.mutate({
                    id: rejectTarget.id,
                    reason: rejectReason.trim(),
                  })
                }
              >
                {rejectMutation.isPending ? 'Rejecting...' : 'Confirm Rejection'}
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </DashboardShell>
  );
}
