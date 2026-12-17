import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';
import { BookingStatus, UserRole, VerificationStatus } from '@stylehub/shared';

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function getDashboardPathForRole(role: UserRole | string): string {
  switch (role) {
    case UserRole.ADMIN:
      return '/dashboard/admin';
    case UserRole.SALON_OWNER:
      return '/dashboard/owner';
    case UserRole.WORKER:
      return '/dashboard/worker';
    case UserRole.CUSTOMER:
    default:
      return '/dashboard/customer';
  }
}

export function formatRoleLabel(role: UserRole | string): string {
  switch (role) {
    case UserRole.ADMIN:
      return 'Administrator';
    case UserRole.SALON_OWNER:
      return 'Salon Owner';
    case UserRole.WORKER:
      return 'Stylist / Worker';
    case UserRole.CUSTOMER:
    default:
      return 'Customer';
  }
}

export function getVerificationBadgeStyle(status: VerificationStatus | string): string {
  switch (status) {
    case VerificationStatus.APPROVED:
      return 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-500/30';
    case VerificationStatus.PENDING:
      return 'bg-amber-500/15 text-amber-700 dark:text-amber-300 border-amber-500/30';
    case VerificationStatus.REJECTED:
      return 'bg-rose-500/15 text-rose-700 dark:text-rose-300 border-rose-500/30';
    case VerificationStatus.SUSPENDED:
      return 'bg-zinc-500/15 text-zinc-700 dark:text-zinc-300 border-zinc-500/30';
    default:
      return 'bg-champagne/15 text-accent-ink border-champagne/30';
  }
}

export function getBookingStatusBadgeStyle(status: BookingStatus | string): string {
  switch (status) {
    case BookingStatus.ACCEPTED:
      return 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-500/30';
    case BookingStatus.PENDING:
      return 'bg-amber-500/15 text-amber-700 dark:text-amber-300 border-amber-500/30';
    case BookingStatus.COMPLETED:
      return 'bg-sky-500/15 text-sky-700 dark:text-sky-300 border-sky-500/30';
    case BookingStatus.REJECTED:
    case BookingStatus.CANCELLED:
      return 'bg-rose-500/15 text-rose-700 dark:text-rose-300 border-rose-500/30';
    default:
      return 'bg-zinc-500/15 text-zinc-700 dark:text-zinc-300 border-zinc-500/30';
  }
}

export function formatINR(amount?: number | null): string {
  if (amount === undefined || amount === null) return '—';
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(amount);
}

export function formatDate(dateString?: string | null): string {
  if (!dateString) return '—';
  return new Date(dateString).toLocaleDateString('en-IN', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

export function formatLocalYyyyMmDd(dateStr: string): string {
  const [y, m, d] = dateStr.split('-').map(Number);
  return new Date(y, m - 1, d).toLocaleDateString('en-IN', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

export function getGoogleMapsDirectionsUrl(salon: {
  latitude?: number | null;
  longitude?: number | null;
  name?: string;
  address?: string;
  city?: string;
}): string {
  if (salon.latitude !== null && salon.latitude !== undefined && salon.longitude !== null && salon.longitude !== undefined) {
    return `https://www.google.com/maps/dir/?api=1&destination=${salon.latitude},${salon.longitude}`;
  }
  const query = encodeURIComponent(`${salon.name ?? ''} ${salon.address ?? ''} ${salon.city ?? ''}`.trim());
  return `https://www.google.com/maps/search/?api=1&query=${query}`;
}
