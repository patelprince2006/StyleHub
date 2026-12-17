import { z } from 'zod';

export const createWorkerSchema = z.object({
  salonId: z.string().trim().min(1, 'Salon selection is required'),
  name: z.string().trim().min(2, 'Worker name must be at least 2 characters').max(100),
  email: z.string().trim().email('Valid email is required').toLowerCase(),
  phone: z
    .string()
    .trim()
    .regex(/^\+?[0-9\s\-()]{7,20}$/, 'Please enter a valid phone number'),
  password: z
    .string()
    .min(8, 'Temporary password must be at least 8 characters')
    .max(100)
    .regex(
      /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d).+$/,
      'Password must include uppercase, lowercase, and a number',
    ),
  specialization: z
    .string()
    .trim()
    .min(2, 'Specialization is required (e.g., Master Colorist)')
    .max(120),
  experience: z.coerce
    .number()
    .int()
    .min(0, 'Experience cannot be negative')
    .max(60, 'Experience must be realistic'),
  bio: z.string().trim().max(1000).optional().nullable(),
});

export const updateWorkerSchema = z.object({
  name: z.string().trim().min(2).max(100).optional(),
  phone: z
    .string()
    .trim()
    .regex(/^\+?[0-9\s\-()]{7,20}$/, 'Please enter a valid phone number')
    .optional(),
  specialization: z.string().trim().min(2).max(120).optional(),
  experience: z.coerce.number().int().min(0).max(60).optional(),
  bio: z.string().trim().max(1000).optional().nullable(),
  isActive: z.boolean().optional(),
});

export const rejectSalonSchema = z.object({
  reason: z
    .string()
    .trim()
    .min(10, 'Please provide a clear rejection reason (at least 10 characters)')
    .max(500),
});

export const suspendSalonSchema = z.object({
  reason: z.string().trim().min(5, 'Please provide a suspension reason').max(500).optional(),
});

export const contactFormSchema = z.object({
  name: z.string().trim().min(2, 'Name must be at least 2 characters').max(100),
  email: z.string().trim().email('Please enter a valid email address'),
  subject: z.string().trim().min(4, 'Subject must be at least 4 characters').max(150),
  message: z.string().trim().min(15, 'Message must be at least 15 characters').max(2000),
});

export const assignWorkerServicesSchema = z.object({
  serviceIds: z.array(z.string().trim().min(1)),
});

export type CreateWorkerInput = z.infer<typeof createWorkerSchema>;
export type UpdateWorkerInput = z.infer<typeof updateWorkerSchema>;
export type AssignWorkerServicesInput = z.infer<typeof assignWorkerServicesSchema>;
export type RejectSalonInput = z.infer<typeof rejectSalonSchema>;
export type SuspendSalonInput = z.infer<typeof suspendSalonSchema>;
export type ContactFormInput = z.infer<typeof contactFormSchema>;
