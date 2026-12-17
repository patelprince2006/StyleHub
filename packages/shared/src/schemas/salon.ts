import { z } from 'zod';
import { DayOfWeek, GenderFocus, SalonOperationalStatus } from '../enums';

const timeRegex = /^([01]\d|2[0-3]):([0-5]\d)$/;

export const workingHourSchema = z
  .object({
    dayOfWeek: z.nativeEnum(DayOfWeek),
    openingTime: z.string().regex(timeRegex, 'Use HH:MM 24-hour format').default('09:00'),
    closingTime: z.string().regex(timeRegex, 'Use HH:MM 24-hour format').default('20:00'),
    breakStart: z
      .string()
      .regex(timeRegex, 'Use HH:MM 24-hour format')
      .optional()
      .nullable()
      .or(z.literal('')),
    breakEnd: z
      .string()
      .regex(timeRegex, 'Use HH:MM 24-hour format')
      .optional()
      .nullable()
      .or(z.literal('')),
    isClosed: z.boolean().default(false),
  })
  .refine((val) => val.isClosed || val.openingTime < val.closingTime, {
    message: 'Closing time must be after opening time',
    path: ['closingTime'],
  })
  .refine(
    (val) => {
      if (!val.breakStart && !val.breakEnd) return true;
      if (!val.breakStart || !val.breakEnd) return false;
      return (
        val.breakStart < val.breakEnd &&
        val.breakStart >= val.openingTime &&
        val.breakEnd <= val.closingTime
      );
    },
    {
      message: 'Break start and end must fall within opening hours',
      path: ['breakEnd'],
    },
  );

const optionalUrl = z
  .string()
  .trim()
  .refine((v) => v === '' || /^https?:\/\/.+/.test(v), 'Must be a valid URL')
  .optional()
  .nullable();

export const createSalonSchema = z.object({
  name: z.string().trim().min(2, 'Salon name must be at least 2 characters').max(120),
  email: z.string().trim().email('Please enter a valid salon contact email').toLowerCase(),
  phone: z
    .string()
    .trim()
    .regex(/^\+?[0-9\s\-()]{7,20}$/, 'Please enter a valid phone number'),
  description: z
    .string()
    .trim()
    .min(20, 'Description must be at least 20 characters')
    .max(2000),
  category: z.string().trim().min(2, 'Please select a salon category').max(80),
  genderFocus: z.nativeEnum(GenderFocus).optional(),
  logo: optionalUrl,
  coverImage: optionalUrl,
  gallery: z.array(z.string().trim().url('Each gallery item must be a valid URL')).max(12).optional(),
  address: z.string().trim().min(5, 'Full street address is required').max(255),
  city: z.string().trim().min(2, 'City is required').max(100),
  state: z.string().trim().min(2, 'State / Province is required').max(100),
  postalCode: z.string().trim().min(3, 'Postal code is required').max(20),
  latitude: z.number().min(-90).max(90).optional().nullable(),
  longitude: z.number().min(-180).max(180).optional().nullable(),
  slotIntervalMinutes: z.coerce.number().int().min(5).max(120).optional(),
  bufferMinutes: z.coerce.number().int().min(0).max(60).optional(),
  cancellationWindowMinutes: z.coerce.number().int().min(0).max(1440).optional(),
  cancellationPolicy: z.string().trim().max(1000).optional().nullable(),
  workingHours: z.array(workingHourSchema).min(1, 'Provide working hours').max(7),
});

export const updateSalonSchema = createSalonSchema.partial();

export const updateSalonStatusSchema = z.object({
  operationalStatus: z.nativeEnum(SalonOperationalStatus),
  manualClosureReason: z.string().trim().max(300).optional().nullable(),
});

export type WorkingHourInput = z.infer<typeof workingHourSchema>;
export type CreateSalonInput = z.infer<typeof createSalonSchema>;
export type UpdateSalonInput = z.infer<typeof updateSalonSchema>;
export type UpdateSalonStatusInput = z.infer<typeof updateSalonStatusSchema>;
