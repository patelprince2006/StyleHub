import { z } from 'zod';
import { DayOfWeek } from '../enums';

const dateRegex = /^\d{4}-\d{2}-\d{2}$/;
const timeRegex = /^([01]\d|2[0-3]):([0-5]\d)$/;

export const workerScheduleItemSchema = z
  .object({
    dayOfWeek: z.nativeEnum(DayOfWeek),
    startTime: z.string().regex(timeRegex, 'Use HH:MM 24-hour format').default('09:30'),
    endTime: z.string().regex(timeRegex, 'Use HH:MM 24-hour format').default('20:00'),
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
    isAvailable: z.boolean().default(true),
  })
  .refine((val) => !val.isAvailable || val.startTime < val.endTime, {
    message: 'End time must be after start time',
    path: ['endTime'],
  });

export const updateWorkerScheduleSchema = z.object({
  schedules: z.array(workerScheduleItemSchema).min(1).max(7),
});

export const createWorkerLeaveSchema = z
  .object({
    startDate: z.string().regex(dateRegex, 'Start date must be YYYY-MM-DD'),
    endDate: z.string().regex(dateRegex, 'End date must be YYYY-MM-DD'),
    reason: z.string().trim().max(300).optional().nullable(),
  })
  .refine((val) => val.startDate <= val.endDate, {
    message: 'End date cannot be before start date',
    path: ['endDate'],
  });

export const createSalonHolidaySchema = z
  .object({
    date: z.string().regex(dateRegex, 'Date must be YYYY-MM-DD'),
    title: z.string().trim().min(2, 'Title is required').max(120),
    isClosed: z.boolean().default(true),
    specialOpenTime: z
      .string()
      .regex(timeRegex, 'Use HH:MM 24-hour format')
      .optional()
      .nullable()
      .or(z.literal('')),
    specialCloseTime: z
      .string()
      .regex(timeRegex, 'Use HH:MM 24-hour format')
      .optional()
      .nullable()
      .or(z.literal('')),
  })
  .refine(
    (val) => {
      if (val.isClosed) return true;
      if (!val.specialOpenTime || !val.specialCloseTime) return false;
      return val.specialOpenTime < val.specialCloseTime;
    },
    {
      message: 'Special opening hours must have close time after open time',
      path: ['specialCloseTime'],
    },
  );

export type WorkerScheduleItemInput = z.infer<typeof workerScheduleItemSchema>;
export type UpdateWorkerScheduleInput = z.infer<typeof updateWorkerScheduleSchema>;
export type CreateWorkerLeaveInput = z.infer<typeof createWorkerLeaveSchema>;
export type CreateSalonHolidayInput = z.infer<typeof createSalonHolidaySchema>;
