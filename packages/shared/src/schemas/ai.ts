import { z } from 'zod';
import {
  FaceShapeCategory,
  HairLengthCategory,
  HairstyleCategory,
  HairTextureCategory,
  HairTypeCategory,
  MaintenanceLevel,
} from '../enums';

export const updateFaceAnalysisSchema = z.object({
  correctedFaceShape: z.nativeEnum(FaceShapeCategory),
});

export const recommendHairstylesSchema = z.object({
  faceShape: z.nativeEnum(FaceShapeCategory),
  hairLength: z.nativeEnum(HairLengthCategory),
  hairTexture: z.nativeEnum(HairTextureCategory),
  hairType: z.nativeEnum(HairTypeCategory),
  maintenance: z.nativeEnum(MaintenanceLevel).default(MaintenanceLevel.LOW),
  preferredCategory: z.nativeEnum(HairstyleCategory).optional(),
  preferredHairstyle: z.string().trim().max(120).optional().nullable(),
});

export const recommendSalonsSchema = z.object({
  hairstyleId: z.string().trim().optional().nullable(),
  hairstyleName: z.string().trim().min(1, 'Hairstyle selection is required').max(120),
  lat: z.coerce.number().min(-90).max(90).optional().nullable(),
  lng: z.coerce.number().min(-180).max(180).optional().nullable(),
  city: z.string().trim().max(80).optional().nullable(),
  radiusKm: z.coerce.number().min(1).max(100).default(25),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
  weights: z
    .object({
      expertise: z.coerce.number().min(0).max(1).default(0.3),
      rating: z.coerce.number().min(0).max(1).default(0.25),
      distance: z.coerce.number().min(0).max(1).default(0.2),
      availability: z.coerce.number().min(0).max(1).default(0.15),
      price: z.coerce.number().min(0).max(1).default(0.1),
    })
    .optional(),
});

export const saveAiStyleResultSchema = z.object({
  analysisId: z.string().trim().optional().nullable(),
  hairstyleId: z.string().trim().min(1, 'Hairstyle ID is required'),
  hairstyleNameSnapshot: z.string().trim().min(1).max(120),
  sourceImageReference: z.string().trim().max(2_000_000).optional().nullable(),
  generatedImageReference: z.string().trim().min(1).max(2_000_000),
  jobId: z.string().trim().optional().nullable(),
  providerMode: z.string().trim().default('local_cv_demo'),
  isFavorite: z.boolean().default(false),
  notes: z.string().trim().max(400).optional().nullable(),
});

export const aiChatRequestSchema = z.object({
  chatId: z.string().trim().optional().nullable(),
  message: z.string().trim().min(2, 'Please enter a question').max(1500),
  faceShape: z.nativeEnum(FaceShapeCategory).optional().nullable(),
  hairType: z.nativeEnum(HairTypeCategory).optional().nullable(),
  hairTexture: z.nativeEnum(HairTextureCategory).optional().nullable(),
  preferredHairstyle: z.string().trim().max(120).optional().nullable(),
  city: z.string().trim().max(80).optional().nullable(),
});

export const addToCartSchema = z.object({
  productId: z.string().trim().min(1, 'Product ID is required'),
  quantity: z.coerce.number().int().min(1).max(10).default(1),
});

export const updateCartItemSchema = z.object({
  quantity: z.coerce.number().int().min(1).max(10),
});

export const buyNowProductSchema = z.object({
  productId: z.string().trim().min(1),
  quantity: z.coerce.number().int().min(1).max(10).default(1),
  shippingAddress: z.string().trim().min(5).max(300).optional(),
});

export type UpdateFaceAnalysisInput = z.infer<typeof updateFaceAnalysisSchema>;
export type RecommendHairstylesInput = z.infer<typeof recommendHairstylesSchema>;
export type RecommendSalonsInput = z.infer<typeof recommendSalonsSchema>;
export type SaveAiStyleResultInput = z.infer<typeof saveAiStyleResultSchema>;
export type AiChatRequestInput = z.infer<typeof aiChatRequestSchema>;
export type AddToCartInput = z.infer<typeof addToCartSchema>;
export type UpdateCartItemInput = z.infer<typeof updateCartItemSchema>;
export type BuyNowProductInput = z.infer<typeof buyNowProductSchema>;
