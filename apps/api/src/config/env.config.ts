import { z } from 'zod';

const DEV_AI_KEY = 'stylehub-ai-internal-dev-key';

const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  WEB_APP_URL: z.preprocess(
    (value) => value === '' ? undefined : value,
    z.string().url().refine((value) => /^https?:\/\//i.test(value), 'Expected an HTTP(S) URL').optional(),
  ),
  SWAGGER_ENABLED: z.string().optional().transform((value) => value === 'true'),
  PORT: z.coerce.number().default(4000),
  APP_TIMEZONE: z.string().default('Asia/Kolkata'),
  DATABASE_URL: z.string().min(1, 'DATABASE_URL is required'),
  REDIS_URL: z.string().default('redis://localhost:6379'),
  REDIS_ENABLED: z
    .string()
    .optional()
    .transform((v) => v === 'true'),
  JWT_ACCESS_SECRET: z.string().min(16, 'JWT_ACCESS_SECRET must be at least 16 characters'),
  JWT_REFRESH_SECRET: z.string().min(16, 'JWT_REFRESH_SECRET must be at least 16 characters'),
  JWT_ACCESS_EXPIRES_IN: z.string().default('15m'),
  JWT_REFRESH_EXPIRES_IN: z.string().default('7d'),
  CORS_ORIGIN: z.string().default('http://localhost:3000'),
  CLOUDINARY_CLOUD_NAME: z.string().optional(),
  CLOUDINARY_API_KEY: z.string().optional(),
  CLOUDINARY_API_SECRET: z.string().optional(),
  CLOUDINARY_FOLDER: z.string().default('stylehub'),
  PRIVATE_UPLOAD_STORAGE: z.enum(['cloudinary', 'database']).default('cloudinary'),
  PRIVATE_UPLOAD_BUDGET_MB: z.coerce.number().int().positive().default(100),
  GOOGLE_MAPS_API_KEY: z.string().optional(),
  FIREBASE_PROJECT_ID: z.string().optional(),
  FIREBASE_CLIENT_EMAIL: z.string().optional(),
  FIREBASE_PRIVATE_KEY: z.string().optional(),
  AI_SERVICE_URL: z.string().default('http://localhost:8000'),
  AI_SERVICE_API_KEY: z.string().trim().optional(),
  AI_SERVICE_TIMEOUT_MS: z.coerce.number().default(45000),
  MAIL_PROVIDER: z.preprocess(
    (value) => (value === '' ? undefined : value),
    z.enum(['resend', 'smtp', 'console']).optional(),
  ),
  MAIL_FROM: z.string().trim().min(1).default('StyleHub <no-reply@stylehub.dev>'),
  RESEND_API_KEY: z.string().trim().optional(),
  SMTP_HOST: z.string().trim().optional(),
  SMTP_PORT: z.coerce.number().int().positive().default(587),
  SMTP_SECURE: z
    .string()
    .optional()
    .transform((value) => value === 'true'),
  SMTP_USER: z.string().trim().optional(),
  SMTP_PASS: z.string().optional(),
});

export type EnvConfig = z.infer<typeof envSchema>;

export function validateEnv(config: Record<string, unknown>): EnvConfig {
  const parsed = envSchema.safeParse(config);
  if (!parsed.success) {
    const errors = parsed.error.issues
      .map((i) => `${i.path.join('.')}: ${i.message}`)
      .join('; ');
    throw new Error(`Environment configuration error: ${errors}`);
  }
  const env = parsed.data;
  if (env.NODE_ENV === 'production') {
    const errors: string[] = [];
    for (const key of ['JWT_ACCESS_SECRET', 'JWT_REFRESH_SECRET'] as const) {
      if (env[key].trim().length < 32 || env[key].startsWith('replace_with_strong_random_')) {
        errors.push(`${key} must be a non-placeholder secret of at least 32 characters`);
      }
    }
    if (env.JWT_ACCESS_SECRET.trim() === env.JWT_REFRESH_SECRET.trim()) {
      errors.push('JWT_ACCESS_SECRET and JWT_REFRESH_SECRET must be distinct');
    }
    if (!env.AI_SERVICE_API_KEY || env.AI_SERVICE_API_KEY === DEV_AI_KEY) {
      errors.push('AI_SERVICE_API_KEY must be explicitly configured in production');
    }
    if (errors.length) throw new Error(`Environment configuration error: ${errors.join('; ')}`);
  }
  if (env.MAIL_PROVIDER === 'resend' && !env.RESEND_API_KEY) {
    throw new Error('Environment configuration error: RESEND_API_KEY is required when MAIL_PROVIDER=resend');
  }
  if (env.MAIL_PROVIDER === 'smtp' && !env.SMTP_HOST) {
    throw new Error('Environment configuration error: SMTP_HOST is required when MAIL_PROVIDER=smtp');
  }
  return {
    ...env,
    AI_SERVICE_API_KEY: env.AI_SERVICE_API_KEY ?? DEV_AI_KEY,
    SWAGGER_ENABLED: env.NODE_ENV !== 'production' || env.SWAGGER_ENABLED,
  };
}
