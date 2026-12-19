import { z } from 'zod';

const dateRegex = /^\d{4}-\d{2}-\d{2}$/;
const timeRegex = /^([01]\d|2[0-3]):([0-5]\d)$/;

export const createBookingSchema = z.object({
  salonId: z.string().trim().min(1, 'Salon selection is required'),
  serviceId: z.string().trim().min(1, 'Service selection is required'),
  workerId: z.string().trim().optional().nullable(), // null/omitted => auto-assign any available worker
  bookingDate: z.string().regex(dateRegex, 'Date must be in YYYY-MM-DD format'),
  startTime: z.string().regex(timeRegex, 'Time must be in HH:MM 24-hour format'),
  notes: z.string().trim().max(500).optional().nullable(),
  hairstyleId: z.string().trim().optional().nullable(),
  styleNameSnapshot: z.string().trim().max(120).optional().nullable(),
});

export const rejectBookingSchema = z.object({
  reason: z.string().trim().min(5, 'Please provide a rejection reason (min 5 chars)').max(500),
});

export const cancelBookingSchema = z.object({
  reason: z.string().trim().max(500).optional().nullable(),
});

export const rescheduleBookingSchema = z.object({
  bookingDate: z.string().regex(dateRegex, 'Date must be in YYYY-MM-DD format'),
  startTime: z.string().regex(timeRegex, 'Time must be in HH:MM 24-hour format'),
  workerId: z.string().trim().optional().nullable(),
  reason: z.string().trim().max(500).optional().nullable(),
});

export type CreateBookingInput = z.infer<typeof createBookingSchema>;
export type RejectBookingInput = z.infer<typeof rejectBookingSchema>;
export type CancelBookingInput = z.infer<typeof cancelBookingSchema>;
export type RescheduleBookingInput = z.infer<typeof rescheduleBookingSchema>;
