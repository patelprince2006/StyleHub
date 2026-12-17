export enum UserRole {
  CUSTOMER = 'CUSTOMER',
  SALON_OWNER = 'SALON_OWNER',
  WORKER = 'WORKER',
  ADMIN = 'ADMIN',
}

export enum VerificationStatus {
  PENDING = 'PENDING',
  APPROVED = 'APPROVED',
  REJECTED = 'REJECTED',
  SUSPENDED = 'SUSPENDED',
}

export enum SalonOperationalStatus {
  OPEN = 'OPEN',
  CLOSED = 'CLOSED',
  TEMPORARILY_CLOSED = 'TEMPORARILY_CLOSED',
}

export enum DayOfWeek {
  MONDAY = 'MONDAY',
  TUESDAY = 'TUESDAY',
  WEDNESDAY = 'WEDNESDAY',
  THURSDAY = 'THURSDAY',
  FRIDAY = 'FRIDAY',
  SATURDAY = 'SATURDAY',
  SUNDAY = 'SUNDAY',
}

export enum BookingStatus {
  PENDING = 'PENDING',
  ACCEPTED = 'ACCEPTED',
  REJECTED = 'REJECTED',
  CANCELLED = 'CANCELLED',
  COMPLETED = 'COMPLETED',
  NO_SHOW = 'NO_SHOW',
}

export enum GenderFocus {
  ALL = 'ALL',
  MEN = 'MEN',
  WOMEN = 'WOMEN',
  UNISEX = 'UNISEX',
}

export enum NotificationType {
  BOOKING_RECEIVED = 'BOOKING_RECEIVED',
  BOOKING_ACCEPTED = 'BOOKING_ACCEPTED',
  BOOKING_REJECTED = 'BOOKING_REJECTED',
  BOOKING_RESCHEDULED = 'BOOKING_RESCHEDULED',
  BOOKING_CANCELLED = 'BOOKING_CANCELLED',
  BOOKING_COMPLETED = 'BOOKING_COMPLETED',
  BOOKING_REMINDER = 'BOOKING_REMINDER',
  SALON_VERIFICATION = 'SALON_VERIFICATION',
  SYSTEM = 'SYSTEM',
}

export const DAYS_OF_WEEK_ORDER: DayOfWeek[] = [
  DayOfWeek.MONDAY,
  DayOfWeek.TUESDAY,
  DayOfWeek.WEDNESDAY,
  DayOfWeek.THURSDAY,
  DayOfWeek.FRIDAY,
  DayOfWeek.SATURDAY,
  DayOfWeek.SUNDAY,
];

export const SALON_CATEGORIES = [
  'Hair & Styling Studio',
  'Unisex Luxury Salon',
  'Bridal & Makeup Atelier',
  'Barbershop & Grooming',
  'Spa, Skin & Aesthetics',
  'Nail & Lash Lounge',
] as const;

export const SERVICE_CATEGORIES = [
  'Haircut & Styling',
  'Beard & Grooming',
  'Hair Colouring',
  'Hair Spa & Treatment',
  'Facial & Skin Care',
  'Bridal & Makeup',
  'Nails & Lashes',
] as const;

export const DEFAULT_SALON_TIMEZONE = 'Asia/Kolkata';

export type SalonCategory = (typeof SALON_CATEGORIES)[number];
export type ServiceCategory = (typeof SERVICE_CATEGORIES)[number];
