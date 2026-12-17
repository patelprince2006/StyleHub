import { z } from 'zod';

export const createReviewSchema = z.object({
  salonId: z.string().trim().min(1, 'Salon ID is required'),
  bookingId: z.string().trim().optional().nullable(),
  workerId: z.string().trim().optional().nullable(),
  rating: z.coerce.number().int().min(1, 'Minimum rating is 1').max(5, 'Maximum rating is 5'),
  comment: z.string().trim().min(5, 'Please share a brief comment (min 5 chars)').max(1000),
});

export const registerDeviceTokenSchema = z.object({
  token: z.string().trim().min(10, 'Invalid FCM token').max(512),
  platform: z.enum(['web', 'android', 'ios']).default('web'),
});

export type CreateReviewInput = z.infer<typeof createReviewSchema>;
export type RegisterDeviceTokenInput = z.infer<typeof registerDeviceTokenSchema>;
