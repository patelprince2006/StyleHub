import { DayOfWeek, UserRole, VerificationStatus } from '../enums';

export interface ApiResponse<T> {
  success: boolean;
  message?: string;
  data: T;
  meta?: PaginationMeta;
  timestamp: string;
}

export interface ApiErrorResponse {
  success: false;
  statusCode: number;
  message: string | string[];
  error?: string;
  timestamp: string;
  path: string;
}

export interface PaginationMeta {
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

export interface AuthUser {
  id: string;
  name: string;
  email: string;
  phone: string | null;
  role: UserRole;
  profileImage: string | null;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
  customerProfile?: CustomerProfileDto | null;
}

export interface CustomerProfileDto {
  id: string;
  userId: string;
  address: string | null;
  city: string | null;
  state: string | null;
  postalCode: string | null;
  latitude: number | null;
  longitude: number | null;
}

export interface SalonWorkingHourDto {
  id: string;
  salonId: string;
  dayOfWeek: DayOfWeek;
  openingTime: string;
  closingTime: string;
  isClosed: boolean;
}

export interface SalonDto {
  id: string;
  ownerId: string;
  name: string;
  email: string;
  phone: string;
  description: string;
  category: string;
  logo: string | null;
  coverImage: string | null;
  address: string;
  city: string;
  state: string;
  postalCode: string;
  latitude: number | null;
  longitude: number | null;
  verificationStatus: VerificationStatus;
  rejectionReason: string | null;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
  owner?: Pick<AuthUser, 'id' | 'name' | 'email' | 'phone'>;
  workingHours?: SalonWorkingHourDto[];
  _count?: {
    workers: number;
  };
}

export interface WorkerProfileDto {
  id: string;
  userId: string;
  salonId: string;
  specialization: string;
  experience: number;
  bio: string | null;
  createdAt: string;
  updatedAt: string;
  user?: Pick<AuthUser, 'id' | 'name' | 'email' | 'phone' | 'profileImage' | 'isActive'>;
  salon?: SalonDto;
}

export interface AdminActivityDto {
  id: string;
  adminId: string;
  action: string;
  description: string;
  createdAt: string;
  admin?: Pick<AuthUser, 'id' | 'name' | 'email'>;
}

export interface AdminDashboardDto {
  stats: {
    totalUsers: number;
    totalCustomers: number;
    totalOwners: number;
    totalWorkers: number;
    totalSalons: number;
    pendingSalons: number;
    approvedSalons: number;
    rejectedSalons: number;
    suspendedSalons: number;
  };
  recentUsers: AuthUser[];
  recentSalons: SalonDto[];
  recentActivity: AdminActivityDto[];
}
