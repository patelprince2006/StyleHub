import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';
import { UserRole, VerificationStatus } from '@stylehub/shared';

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
      return 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30';
    case VerificationStatus.PENDING:
      return 'bg-amber-500/15 text-amber-300 border-amber-500/30';
    case VerificationStatus.REJECTED:
      return 'bg-rose-500/15 text-rose-300 border-rose-500/30';
    case VerificationStatus.SUSPENDED:
      return 'bg-zinc-500/15 text-zinc-300 border-zinc-500/30';
    default:
      return 'bg-[#C9A46A]/15 text-[#E8D4B0] border-[#C9A46A]/30';
  }
}

export function formatDate(dateString?: string | null): string {
  if (!dateString) return '—';
  return new Date(dateString).toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}
