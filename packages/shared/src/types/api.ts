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
  emailVerifiedAt?: string | null;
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
  status?: 'PENDING' | 'APPROVED' | 'DECLINED' | 'WITHDRAWN';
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
  hairstyleId?: string | null;
  styleNameSnapshot?: string | null;
  hairstyle?: HairstyleDto | null;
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

// ================================
// Phase 3: AI Style Studio & Marketplace DTOs
// ================================

export interface HairstyleDto {
  id: string;
  name: string;
  slug: string;
  category: string; // 'MEN' | 'WOMEN'
  hairLength: string; // 'SHORT' | 'MEDIUM' | 'LONG'
  hairTexture: string; // 'STRAIGHT' | 'WAVY' | 'CURLY' | 'COILY'
  hairType: string; // 'FINE' | 'MEDIUM' | 'THICK'
  maintenance: string; // 'LOW' | 'MEDIUM' | 'HIGH'
  faceShapes: string[];
  description: string;
  stylingTips: string;
  matchingServiceKeywords: string[];
  previewImage: string;
  isActive: boolean;
}

export interface FaceLandmarkPoint {
  name: string;
  x: number; // Normalized 0..1
  y: number; // Normalized 0..1
}

export interface FaceMeasurementsDto {
  faceLengthPx: number;
  foreheadWidthPx: number;
  cheekboneWidthPx: number;
  jawlineWidthPx: number;
  lengthToWidthRatio: number;
  jawToForeheadRatio: number;
  imageWidth: number;
  imageHeight: number;
}

export interface FaceAnalysisDto {
  id?: string;
  userId?: string;
  imageReference?: string | null;
  estimatedFaceShape: string;
  correctedFaceShape?: string | null;
  confidence: number;
  uncertaintyNote: string;
  explanation: string;
  measurements: FaceMeasurementsDto;
  landmarks: FaceLandmarkPoint[];
  recommendedHairstyles: HairstyleDto[];
  providerMode: string;
  isDemoMode: boolean;
  disclaimer: string;
  createdAt?: string;
}

export interface TryOnJobDto {
  jobId: string;
  status: 'QUEUED' | 'PROCESSING' | 'COMPLETED' | 'FAILED';
  progress: number;
  hairstyleId: string;
  hairstyleName: string;
  providerMode: string;
  isDemoMode: boolean;
  providerLabel: string;
  generatedImageDataUrl?: string | null;
  identityPreservedNote?: string;
  errorMessage?: string | null;
  createdAt: string;
  completedAt?: string | null;
}

export interface AIStyleResultDto {
  id: string;
  userId: string;
  analysisId: string | null;
  hairstyleId: string;
  hairstyleNameSnapshot: string;
  sourceImageReference: string | null;
  generatedImageReference: string;
  jobId: string | null;
  providerMode: string;
  isFavorite: boolean;
  notes: string | null;
  createdAt: string;
  hairstyle?: HairstyleDto;
  analysis?: FaceAnalysisDto | null;
}

export interface HairstyleRecommendationItemDto {
  hairstyle: HairstyleDto;
  suitabilityScore: number;
  explanation: string;
  relatedServices: Array<{
    id: string;
    name: string;
    price: number;
    durationMinutes: number;
    salonId: string;
    salonName: string;
    salonCity: string;
  }>;
}

export interface SmartSalonRecommendationDto {
  salonId: string;
  salonName: string;
  salonCoverImage: string | null;
  city: string;
  address: string;
  rating: number;
  reviewCount: number;
  distanceKm: number | null;
  isOpenNow: boolean;
  nextAvailableSlot: string | null;
  nextAvailableDate: string | null;
  matchingService: {
    id: string;
    name: string;
    price: number;
    durationMinutes: number;
  };
  topWorker: {
    id: string;
    name: string;
    specialization: string;
    experience: number;
    averageRating: number;
  } | null;
  recommendationScore: number; // 0-100
  scoreBreakdown: {
    expertise: number;
    rating: number;
    distance: number;
    availability: number;
    price: number;
  };
  reasons: string[];
}

export interface ProductDto {
  id: string;
  salonId: string | null;
  name: string;
  brand: string;
  category: string;
  description: string;
  price: number;
  volume: string | null;
  stock: number;
  image: string;
  rating: number;
  reviewCount: number;
  suitableHairTypes: string[];
  suitableHairstyles: string[];
  isActive: boolean;
  salon?: Pick<SalonDto, 'id' | 'name' | 'city'> | null;
}

export interface CartItemDto {
  id: string;
  userId: string;
  productId: string;
  quantity: number;
  createdAt: string;
  product: ProductDto;
}

export interface ProductOrderDto {
  paidAt?: string | null;
  gatewayOrderId?: string | null;
  id: string;
  orderCode: string;
  userId: string;
  totalAmount: number;
  status: string;
  shippingAddress: string | null;
  createdAt: string;
  items: Array<{
    id: string;
    productId: string;
    productNameSnapshot: string;
    unitPriceSnapshot: number;
    quantity: number;
    product?: ProductDto;
  }>;
}

export interface AIChatMessageDto {
  id: string;
  chatId: string;
  role: 'USER' | 'ASSISTANT' | 'SYSTEM';
  content: string;
  recommendedProducts?: ProductDto[];
  recommendedSalons?: SmartSalonRecommendationDto[];
  providerMode?: string;
  createdAt: string;
}

export interface AIChatDto {
  id: string;
  userId: string;
  conversationTitle: string;
  createdAt: string;
  updatedAt: string;
  messages?: AIChatMessageDto[];
}

export interface AIStudioCapabilitiesDto {
  aiServiceReachable: boolean;
  mediapipeAvailable: boolean;
  externalTryOnConfigured: boolean;
  externalChatConfigured: boolean;
  activeTryOnProvider: string;
  activeFaceProvider: string;
  activeChatProvider: string;
  isDemoTryOn: boolean;
  isDemoChat: boolean;
  disclaimer: string;
}
