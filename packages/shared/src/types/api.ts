import {
  BookingStatus,
  DayOfWeek,
  GenderFocus,
  NotificationType,
  SalonOperationalStatus,
  UserRole,
  VerificationStatus,
} from '../enums';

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
  breakStart?: string | null;
  breakEnd?: string | null;
  isClosed: boolean;
}

export interface SalonHolidayDto {
  id: string;
  salonId: string;
  date: string;
  title: string;
  isClosed: boolean;
  specialOpenTime: string | null;
  specialCloseTime: string | null;
  createdAt: string;
}

export interface WorkerScheduleDto {
  id: string;
  workerId: string;
  dayOfWeek: DayOfWeek;
  startTime: string;
  endTime: string;
  breakStart: string | null;
  breakEnd: string | null;
  isAvailable: boolean;
}

export interface WorkerLeaveDto {
  id: string;
  workerId: string;
  startDate: string;
  endDate: string;
  reason: string | null;
  createdAt: string;
}

export interface ServiceDto {
  id: string;
  salonId: string;
  name: string;
  category: string;
  description: string;
  price: number;
  durationMinutes: number;
  genderFocus: GenderFocus;
  image: string | null;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
  workers?: Array<{
    workerId: string;
    worker?: Pick<WorkerProfileDto, 'id' | 'specialization' | 'experience'> & {
      user?: Pick<AuthUser, 'id' | 'name' | 'profileImage'>;
    };
  }>;
}

export interface SalonDto {
  id: string;
  ownerId: string;
  name: string;
  email: string;
  phone: string;
  description: string;
  category: string;
  genderFocus: GenderFocus;
  logo: string | null;
  coverImage: string | null;
  gallery: string[];
  address: string;
  city: string;
  state: string;
  postalCode: string;
  latitude: number | null;
  longitude: number | null;
  verificationStatus: VerificationStatus;
  operationalStatus: SalonOperationalStatus;
  manualClosureReason: string | null;
  slotIntervalMinutes: number;
  bufferMinutes: number;
  cancellationWindowMinutes: number;
  cancellationPolicy: string | null;
  averageRating: number;
  reviewCount: number;
  rejectionReason: string | null;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
  // Computed live fields on public discovery & details endpoints
  isCurrentlyOpen?: boolean;
  statusLabel?: string;
  distanceKm?: number | null;
  startingPrice?: number | null;
  nextAvailableSlot?: string | null;
  isFavorite?: boolean;
  owner?: Pick<AuthUser, 'id' | 'name' | 'email' | 'phone'>;
  workingHours?: SalonWorkingHourDto[];
  holidays?: SalonHolidayDto[];
  services?: ServiceDto[];
  workers?: WorkerProfileDto[];
  _count?: {
    workers: number;
    services?: number;
    reviews?: number;
    bookings?: number;
  };
}

export interface WorkerProfileDto {
  id: string;
  userId: string;
  salonId: string;
  specialization: string;
  experience: number;
  bio: string | null;
  averageRating?: number;
  reviewCount?: number;
  createdAt: string;
  updatedAt: string;
  user?: Pick<AuthUser, 'id' | 'name' | 'email' | 'phone' | 'profileImage' | 'isActive'>;
  salon?: SalonDto;
  schedules?: WorkerScheduleDto[];
  leaves?: WorkerLeaveDto[];
  services?: Array<{
    serviceId: string;
    service?: ServiceDto;
  }>;
}

export interface TimeSlotDto {
  startTime: string;
  endTime: string;
  availableWorkers: Array<{
    id: string;
    name: string;
    specialization: string;
    profileImage: string | null;
    averageRating: number;
  }>;
}

export interface SalonAvailabilityResponseDto {
  salonId: string;
  date: string;
  timezone: string;
  serviceId: string;
  durationMinutes: number;
  isOpenForDate: boolean;
  closureReason: string | null;
  slots: TimeSlotDto[];
}

export interface BookingDto {
  id: string;
  bookingCode: string;
  customerId: string;
  salonId: string;
  workerId: string;
  serviceId: string;
  serviceNameSnapshot: string;
  priceSnapshot: number;
  durationSnapshot: number;
  bookingDate: string;
  startTimeLocal: string;
  endTimeLocal: string;
  startTimeUtc: string;
  endTimeUtc: string;
  timezone: string;
  status: BookingStatus;
  notes: string | null;
  rejectionReason: string | null;
  cancellationReason: string | null;
  rescheduleCount: number;
  completedAt: string | null;
  createdAt: string;
  updatedAt: string;
  customer?: Pick<AuthUser, 'id' | 'name' | 'email' | 'phone' | 'profileImage'>;
  salon?: Pick<
    SalonDto,
    'id' | 'name' | 'address' | 'city' | 'state' | 'phone' | 'email' | 'coverImage' | 'cancellationWindowMinutes' | 'cancellationPolicy'
  >;
  worker?: WorkerProfileDto;
  service?: ServiceDto;
  review?: ReviewDto | null;
}

export interface OwnerBookingOverviewDto {
  todayCount: number;
  pendingCount: number;
  acceptedCount: number;
  completedCount: number;
  cancelledCount: number;
  dailyEarnings: number;
  weeklyOverview: Array<{
    date: string;
    label: string;
    total: number;
    completed: number;
    revenue: number;
  }>;
}

export interface ReviewDto {
  id: string;
  salonId: string;
  customerId: string;
  workerId: string | null;
  bookingId: string | null;
  rating: number;
  comment: string;
  createdAt: string;
  customer?: Pick<AuthUser, 'id' | 'name' | 'profileImage'>;
  worker?: {
    id: string;
    specialization: string;
    user?: Pick<AuthUser, 'id' | 'name'>;
  } | null;
}

export interface NotificationDto {
  id: string;
  userId: string;
  type: NotificationType;
  title: string;
  message: string;
  bookingId: string | null;
  salonId: string | null;
  isRead: boolean;
  createdAt: string;
}

export interface FavoriteSalonDto {
  id: string;
  userId: string;
  salonId: string;
  createdAt: string;
  salon: SalonDto;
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
