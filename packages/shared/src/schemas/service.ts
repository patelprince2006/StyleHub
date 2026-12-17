import { z } from 'zod';
import { GenderFocus } from '../enums';

const optionalUrl = z
  .string()
  .trim()
  .refine((v) => v === '' || /^https?:\/\/.+/.test(v), 'Must be a valid URL')
  .optional()
  .nullable();

export const createServiceSchema = z.object({
  name: z.string().trim().min(2, 'Service name must be at least 2 characters').max(120),
  category: z.string().trim().min(2, 'Category is required').max(80),
  description: z.string().trim().min(10, 'Description must be at least 10 characters').max(1000),
  price: z.coerce.number().min(1, 'Price must be positive').max(1000000),
  durationMinutes: z.coerce.number().int().min(5, 'Duration must be at least 5 mins').max(480),
  genderFocus: z.nativeEnum(GenderFocus).default(GenderFocus.ALL),
  image: optionalUrl,
  isActive: z.boolean().default(true),
  workerIds: z.array(z.string().trim().min(1)).optional(),
});

export const updateServiceSchema = createServiceSchema.partial();

export const assignServiceWorkersSchema = z.object({
  workerIds: z.array(z.string().trim().min(1)),
});

export type CreateServiceInput = z.infer<typeof createServiceSchema>;
export type UpdateServiceInput = z.infer<typeof updateServiceSchema>;
export type AssignServiceWorkersInput = z.infer<typeof assignServiceWorkersSchema>;
