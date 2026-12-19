import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  Logger,
  NotFoundException,
  PayloadTooLargeException,
  ServiceUnavailableException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import {
  AIChatRole,
  BookingStatus,
  FaceShapeCategory,
  GenderFocus,
  HairLengthCategory,
  HairstyleCategory,
  HairTextureCategory,
  HairTypeCategory,
  MaintenanceLevel,
  Prisma,
  SalonOperationalStatus,
  VerificationStatus,
} from '@prisma/client';
import {
  AiChatRequestInput,
  getTodayIstDateString,
  RecommendHairstylesInput,
  RecommendSalonsInput,
  SaveAiStyleResultInput,
  UpdateFaceAnalysisInput,
} from '@stylehub/shared';
import { AvailabilityService } from '../availability/availability.service';
import { PrismaService } from '../prisma/prisma.service';
import { ProductsService } from '../products/products.service';

const ALLOWED_AI_MIMES = new Set(['image/jpeg', 'image/png', 'image/webp']);
const MAX_AI_IMAGE_BYTES = 8 * 1024 * 1024;

function haversineKm(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const R = 6371;
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) * Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return Math.round(R * c * 10) / 10;
}

@Injectable()
export class AiService {
  private readonly logger = new Logger(AiService.name);
  private readonly aiBaseUrl: string;
  private readonly aiApiKey: string;
  private readonly aiTimeoutMs: number;

  constructor(
    private readonly prisma: PrismaService,
    private readonly configService: ConfigService,
    private readonly availabilityService: AvailabilityService,
    private readonly productsService: ProductsService,
  ) {
    this.aiBaseUrl = (
      this.configService.get<string>('AI_SERVICE_URL') || 'http://localhost:8000'
    ).replace(/\/$/, '');
    this.aiApiKey =
      this.configService.get<string>('AI_SERVICE_API_KEY') ||
      'stylehub-ai-internal-dev-key';
    this.aiTimeoutMs = Number(
      this.configService.get<number>('AI_SERVICE_TIMEOUT_MS') || 45000,
    );
  }

  private async fetchAiJson<T>(
    path: string,
    init: RequestInit,
    timeoutMs?: number,
  ): Promise<T> {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs ?? this.aiTimeoutMs);
    try {
      const headers = new Headers(init.headers);
      headers.set('X-AI-Service-Key', this.aiApiKey);
      const res = await fetch(`${this.aiBaseUrl}${path}`, {
        ...init,
        headers,
        signal: controller.signal,
      });

      const text = await res.text();
      let json: Record<string, unknown> = {};
      try {
        json = text ? (JSON.parse(text) as Record<string, unknown>) : {};
      } catch {
        json = { detail: text };
      }

      if (!res.ok) {
        const msg =
          typeof json.detail === 'string'
            ? json.detail
            : `AI Service responded with HTTP ${res.status}`;
        if (res.status === 413) throw new PayloadTooLargeException(msg);
        if (res.status === 400 || res.status === 422) throw new BadRequestException(msg);
        if (res.status === 404) throw new NotFoundException(msg);
        throw new ServiceUnavailableException(msg);
      }

      return json as T;
    } catch (err) {
      if (
        err instanceof BadRequestException ||
        err instanceof NotFoundException ||
        err instanceof PayloadTooLargeException ||
        err instanceof ServiceUnavailableException
      ) {
        throw err;
      }
      this.logger.warn(`FastAPI request failed (${path}): ${(err as Error).message}`);
      throw new ServiceUnavailableException(
        'Python FastAPI AI service is currently unavailable. Please ensure the AI service on port 8000 is running.',
      );
    } finally {
      clearTimeout(timer);
    }
  }

  private validateUploadedImage(file: Express.Multer.File) {
    if (!file) {
      throw new BadRequestException('Portrait image file is required.');
    }
    if (!ALLOWED_AI_MIMES.has(file.mimetype)) {
      throw new BadRequestException(
        'Unsupported image format. Accepted formats: JPG, JPEG, PNG, and WebP.',
      );
    }
    if (file.size > MAX_AI_IMAGE_BYTES) {
      throw new PayloadTooLargeException('Portrait image size must not exceed 8MB.');
    }
  }

  async getCapabilities() {
    const disclaimer =
      'AI analyses provide cosmetic style suggestions only and are not medical or biometric assessments.';
    try {
      const health = await this.fetchAiJson<{
        status: string;
        mediapipeAvailable?: boolean;
        externalTryOnConfigured?: boolean;
        externalChatConfigured?: boolean;
        activeTryOnProvider?: string;
        activeChatProvider?: string;
      }>('/health', { method: 'GET' }, 4000);

      return {
        aiServiceReachable: health.status === 'ok',
        mediapipeAvailable: Boolean(health.mediapipeAvailable),
        externalTryOnConfigured: Boolean(health.externalTryOnConfigured),
        externalChatConfigured: Boolean(health.externalChatConfigured),
        activeTryOnProvider: health.activeTryOnProvider || 'local_cv_demo',
        activeFaceProvider: health.mediapipeAvailable ? 'mediapipe_cv' : 'opencv_heuristic_demo',
        activeChatProvider: health.activeChatProvider || 'grounded_assistant_demo',
        isDemoTryOn: !health.externalTryOnConfigured,
        isDemoChat: !health.externalChatConfigured,
        disclaimer,
      };
    } catch {
      return {
        aiServiceReachable: false,
        mediapipeAvailable: false,
        externalTryOnConfigured: false,
        externalChatConfigured: false,
        activeTryOnProvider: 'offline',
        activeFaceProvider: 'offline',
        activeChatProvider: 'grounded_fallback',
        isDemoTryOn: true,
        isDemoChat: true,
        disclaimer,
      };
    }
  }

  async listHairstyles(filters: {
    search?: string;
    category?: HairstyleCategory;
    hairLength?: HairLengthCategory;
    hairTexture?: HairTextureCategory;
    hairType?: HairTypeCategory;
    maintenance?: MaintenanceLevel;
  }) {
    const rows = await this.prisma.hairstyle.findMany({
      where: {
        isActive: true,
        ...(filters.category ? { category: filters.category } : {}),
        ...(filters.hairLength ? { hairLength: filters.hairLength } : {}),
        ...(filters.hairTexture ? { hairTexture: filters.hairTexture } : {}),
        ...(filters.hairType ? { hairType: filters.hairType } : {}),
        ...(filters.maintenance ? { maintenance: filters.maintenance } : {}),
      },
      orderBy: [{ category: 'asc' }, { name: 'asc' }],
    });

    const q = filters.search?.trim().toLowerCase();
    if (!q) return rows;

    return rows.filter((r) => {
      const hay = `${r.name} ${r.description} ${r.stylingTips} ${(r.matchingServiceKeywords || []).join(' ')}`.toLowerCase();
      return hay.includes(q);
    });
  }

  async analyzeFace(params: {
    userId: string;
    file: Express.Multer.File;
    consentGranted: boolean;
    saveToHistory: boolean;
    imageReference?: string | null;
  }) {
    if (!params.consentGranted) {
      throw new BadRequestException(
        'Explicit privacy consent is required before analyzing your portrait.',
      );
    }
    this.validateUploadedImage(params.file);

    const form = new FormData();
    const blob = new Blob([new Uint8Array(params.file.buffer)], {
      type: params.file.mimetype,
    });
    form.append('image', blob, params.file.originalname || 'portrait.jpg');

    const aiRes = await this.fetchAiJson<{
      estimatedFaceShape: FaceShapeCategory;
      confidence: number;
      uncertaintyNote: string;
      explanation: string;
      measurements: Record<string, unknown>;
      landmarks: Array<{ name: string; x: number; y: number }>;
      recommendedHairstyles: Array<{ slug: string }>;
      providerMode: string;
      isDemoMode: boolean;
      disclaimer: string;
    }>('/ai/analyze-face', {
      method: 'POST',
      body: form,
    });

    const dbStyles = await this.prisma.hairstyle.findMany({
      where: {
        isActive: true,
        faceShapes: { has: aiRes.estimatedFaceShape },
      },
      take: 6,
    });

    // Privacy rule: only persist image reference if the user explicitly requested saving
    const analysis = await this.prisma.aIAnalysis.create({
      data: {
        userId: params.userId,
        imageReference: params.saveToHistory ? (params.imageReference ?? null) : null,
        estimatedFaceShape: aiRes.estimatedFaceShape,
        confidence: aiRes.confidence,
        measurementsJson: aiRes.measurements as Prisma.InputJsonValue,
        landmarksJson: aiRes.landmarks as Prisma.InputJsonValue,
        consentGranted: true,
        providerMode: aiRes.providerMode,
      },
    });

    return {
      id: analysis.id,
      userId: analysis.userId,
      imageReference: analysis.imageReference,
      estimatedFaceShape: analysis.estimatedFaceShape,
      correctedFaceShape: analysis.correctedFaceShape,
      confidence: analysis.confidence,
      uncertaintyNote: aiRes.uncertaintyNote,
      explanation: aiRes.explanation,
      measurements: aiRes.measurements,
      landmarks: aiRes.landmarks,
      recommendedHairstyles: dbStyles.length > 0 ? dbStyles : aiRes.recommendedHairstyles,
      providerMode: aiRes.providerMode,
      isDemoMode: aiRes.isDemoMode,
      disclaimer: aiRes.disclaimer,
      createdAt: analysis.createdAt.toISOString(),
    };
  }

  async correctFaceAnalysis(
    userId: string,
    analysisId: string,
    input: UpdateFaceAnalysisInput,
  ) {
    const existing = await this.prisma.aIAnalysis.findUnique({
      where: { id: analysisId },
    });
    if (!existing) {
      throw new NotFoundException('Face analysis record not found');
    }
    if (existing.userId !== userId) {
      throw new ForbiddenException('You can only update your own face analysis');
    }

    const updated = await this.prisma.aIAnalysis.update({
      where: { id: analysisId },
      data: {
        correctedFaceShape: input.correctedFaceShape as FaceShapeCategory,
      },
    });

    const recommendedHairstyles = await this.prisma.hairstyle.findMany({
      where: {
        isActive: true,
        faceShapes: { has: input.correctedFaceShape as FaceShapeCategory },
      },
      take: 6,
    });

    return {
      ...updated,
      recommendedHairstyles,
    };
  }

  async listMyAnalyses(userId: string) {
    return this.prisma.aIAnalysis.findMany({
      where: { userId },
      orderBy: { createdAt: 'desc' },
      take: 20,
    });
  }

  async deleteAnalysis(userId: string, analysisId: string) {
    const existing = await this.prisma.aIAnalysis.findUnique({
      where: { id: analysisId },
    });
    if (!existing) {
      throw new NotFoundException('Face analysis record not found');
    }
    if (existing.userId !== userId) {
      throw new ForbiddenException('Unauthorized to delete this analysis');
    }
    await this.prisma.aIAnalysis.delete({ where: { id: analysisId } });
    return { deleted: true, id: analysisId };
  }

  async startTryOnJob(params: {
    userId: string;
    file: Express.Multer.File;
    hairstyleId: string;
    consentGranted: boolean;
  }) {
    if (!params.consentGranted) {
      throw new BadRequestException(
        'Explicit customer consent is required before running AI virtual hairstyle try-on.',
      );
    }
    this.validateUploadedImage(params.file);

    const style = await this.prisma.hairstyle.findFirst({
      where: {
        OR: [{ id: params.hairstyleId }, { slug: params.hairstyleId }],
      },
    });
    if (!style) {
      throw new NotFoundException('Selected hairstyle was not found in the StyleHub catalog.');
    }

    const form = new FormData();
    const blob = new Blob([new Uint8Array(params.file.buffer)], {
      type: params.file.mimetype,
    });
    form.append('image', blob, params.file.originalname || 'portrait.jpg');
    form.append('hairstyleId', style.slug);
    form.append('consentGranted', 'true');

    const job = await this.fetchAiJson<Record<string, unknown>>('/ai/try-on', {
      method: 'POST',
      body: form,
    });

    return {
      ...job,
      hairstyleId: style.id,
      hairstyleName: style.name,
    };
  }

  async getTryOnJobStatus(jobId: string) {
    return this.fetchAiJson<Record<string, unknown>>(
      `/ai/try-on/jobs/${encodeURIComponent(jobId)}`,
      { method: 'GET' },
    );
  }

  async recommendHairstyles(input: RecommendHairstylesInput) {
    const dbStyles = await this.prisma.hairstyle.findMany({
      where: { isActive: true },
    });

    let aiResult: {
      recommendations: Array<{
        hairstyle: { slug: string; name: string };
        suitabilityScore: number;
        explanation: string;
      }>;
      disclaimer: string;
      providerMode: string;
    };

    try {
      aiResult = await this.fetchAiJson('/ai/recommend-hairstyles', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...input,
          catalog: dbStyles.map((s) => ({
            id: s.id,
            name: s.name,
            slug: s.slug,
            category: s.category,
            hairLength: s.hairLength,
            hairTexture: s.hairTexture,
            hairType: s.hairType,
            maintenance: s.maintenance,
            faceShapes: s.faceShapes,
            description: s.description,
            stylingTips: s.stylingTips,
            matchingServiceKeywords: s.matchingServiceKeywords,
            previewImage: s.previewImage,
            isActive: s.isActive,
          })),
        }),
      });
    } catch {
      // Deterministic local recommendation fallback using real PostgreSQL catalog
      const fallback = dbStyles
        .filter((s) => !input.preferredCategory || s.category === input.preferredCategory)
        .map((s) => {
          let score = 40;
          const reasons: string[] = [];
          if (s.faceShapes.includes(input.faceShape as FaceShapeCategory)) {
            score += 28;
            reasons.push(`Balances an estimated ${input.faceShape.toLowerCase()} face shape.`);
          }
          if (s.hairLength === input.hairLength) {
            score += 14;
            reasons.push(`Fits your ${input.hairLength.toLowerCase()} length preference.`);
          }
          if (s.hairTexture === input.hairTexture) {
            score += 10;
            reasons.push(`Tailored for ${input.hairTexture.toLowerCase()} texture.`);
          }
          if (s.maintenance === input.maintenance) {
            score += 8;
            reasons.push(`Matches ${input.maintenance.toLowerCase()} maintenance.`);
          }
          return {
            hairstyle: s,
            suitabilityScore: Math.min(score, 99),
            explanation: `${reasons.join(' ')} ${s.stylingTips}`.trim(),
          };
        })
        .sort((a, b) => b.suitabilityScore - a.suitabilityScore)
        .slice(0, 6);

      aiResult = {
        recommendations: fallback.map((f) => ({
          hairstyle: { slug: f.hairstyle.slug, name: f.hairstyle.name },
          suitabilityScore: f.suitabilityScore,
          explanation: f.explanation,
        })),
        disclaimer:
          'Recommendations are cosmetic style suggestions weighted by facial proportions and preferences.',
        providerMode: 'nestjs_catalog_fallback',
      };
    }

    // Attach real matching database salon services to each recommended hairstyle
    const activeServices = await this.prisma.service.findMany({
      where: {
        isActive: true,
        salon: { verificationStatus: VerificationStatus.APPROVED, isActive: true },
      },
      include: {
        salon: { select: { id: true, name: true, city: true } },
      },
      take: 40,
    });

    const enriched = aiResult.recommendations.map((rec) => {
      const dbStyle = dbStyles.find(
        (d) => d.slug === rec.hairstyle.slug || d.name === rec.hairstyle.name,
      );
      const keywords = (
        dbStyle?.matchingServiceKeywords?.length
          ? dbStyle.matchingServiceKeywords
          : ['haircut', 'styling']
      ).map((k: string) => k.toLowerCase());

      const relatedServices = activeServices
        .filter((sv) => {
          const hay = `${sv.name} ${sv.category} ${sv.description}`.toLowerCase();
          return keywords.some((kw: string) => hay.includes(kw));
        })
        .slice(0, 4)
        .map((sv) => ({
          id: sv.id,
          name: sv.name,
          price: sv.price,
          durationMinutes: sv.durationMinutes,
          salonId: sv.salon.id,
          salonName: sv.salon.name,
          salonCity: sv.salon.city,
        }));

      return {
        hairstyle: dbStyle ?? rec.hairstyle,
        suitabilityScore: rec.suitabilityScore,
        explanation: rec.explanation,
        relatedServices,
      };
    });

    return {
      recommendations: enriched,
      disclaimer: aiResult.disclaimer,
      providerMode: aiResult.providerMode,
    };
  }

  async recommendSalons(userId: string | undefined, input: RecommendSalonsInput) {
    const style = input.hairstyleId
      ? await this.prisma.hairstyle.findFirst({
          where: { OR: [{ id: input.hairstyleId }, { slug: input.hairstyleId }] },
        })
      : await this.prisma.hairstyle.findFirst({
          where: { name: { contains: input.hairstyleName, mode: 'insensitive' } },
        });

    const targetDate = input.date || getTodayIstDateString();
    const keywords = (
      style?.matchingServiceKeywords?.length
        ? style.matchingServiceKeywords
        : input.hairstyleName.split(/\s+/).filter((w) => w.length > 2)
    ).map((k) => k.toLowerCase());

    const salons = await this.prisma.salon.findMany({
      where: {
        verificationStatus: VerificationStatus.APPROVED,
        isActive: true,
        ...(input.city?.trim()
          ? { city: { contains: input.city.trim(), mode: 'insensitive' } }
          : {}),
      },
      include: {
        workingHours: true,
        holidays: { where: { date: targetDate } },
        services: { where: { isActive: true } },
        workers: {
          include: {
            user: { select: { id: true, name: true, isActive: true } },
          },
        },
      },
    });

    const candidates: Array<{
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
        category: string;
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
    }> = [];

    for (const s of salons) {
      if (!s.services || s.services.length === 0) continue;

      // Filter strictly to relevant haircut/style services when possible, else best haircut service
      const matchingSvc =
        s.services.find((sv) => {
          const hay = `${sv.name} ${sv.category} ${sv.description}`.toLowerCase();
          return keywords.some((kw) => hay.includes(kw));
        }) ||
        s.services.find((sv) =>
          `${sv.name} ${sv.category}`.toLowerCase().includes('haircut'),
        ) ||
        s.services[0];

      const distanceKm =
        input.lat != null && input.lng != null && s.latitude != null && s.longitude != null
          ? haversineKm(input.lat, input.lng, s.latitude, s.longitude)
          : null;

      if (distanceKm !== null && distanceKm > (input.radiusKm ?? 25)) {
        continue;
      }

      const activeWorkers = (s.workers || [])
        .filter((w) => w.user?.isActive !== false)
        .sort((a, b) => b.experience - a.experience);

      const topW = activeWorkers[0] || null;
      const openState = this.availabilityService.computeSalonOpenState(s, new Date());

      let nextAvailableSlot: string | null = null;
      try {
        const avail = await this.availabilityService.getAvailableSlots({
          salonId: s.id,
          date: targetDate,
          serviceId: matchingSvc.id,
        });
        if (avail.slots.length > 0) {
          nextAvailableSlot = avail.slots[0].startTime;
        }
      } catch {
        nextAvailableSlot = null;
      }

      candidates.push({
        salonId: s.id,
        salonName: s.name,
        salonCoverImage: s.coverImage || null,
        city: s.city,
        address: s.address,
        rating: s.averageRating || 0,
        reviewCount: s.reviewCount || 0,
        distanceKm,
        isOpenNow:
          s.operationalStatus === SalonOperationalStatus.OPEN && openState.isCurrentlyOpen,
        nextAvailableSlot,
        nextAvailableDate: nextAvailableSlot ? targetDate : null,
        matchingService: {
          id: matchingSvc.id,
          name: matchingSvc.name,
          category: matchingSvc.category,
          price: matchingSvc.price,
          durationMinutes: matchingSvc.durationMinutes,
        },
        topWorker: topW
          ? {
              id: topW.id,
              name: topW.user?.name || 'Senior Stylist',
              specialization: topW.specialization,
              experience: topW.experience,
              averageRating: topW.averageRating || 0,
            }
          : null,
      });
    }

    if (candidates.length === 0) {
      return {
        recommendations: [],
        hairstyle: style,
      };
    }

    let rankedResult: {
      recommendations: Array<Record<string, unknown>>;
    };
    try {
      rankedResult = await this.fetchAiJson('/ai/recommend-salons', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          hairstyleName: input.hairstyleName,
          hairstyleKeywords: keywords,
          radiusKm: input.radiusKm ?? 25,
          weights: input.weights ?? {
            expertise: 0.3,
            rating: 0.25,
            distance: 0.2,
            availability: 0.15,
            price: 0.1,
          },
          candidates,
        }),
      });
    } catch {
      // Deterministic ranking fallback if FastAPI offline
      const sorted = [...candidates].sort((a, b) => {
        const scoreA =
          (a.rating || 4) * 15 +
          (a.isOpenNow ? 20 : 0) +
          (a.nextAvailableSlot ? 15 : 0) -
          (a.distanceKm ?? 5);
        const scoreB =
          (b.rating || 4) * 15 +
          (b.isOpenNow ? 20 : 0) +
          (b.nextAvailableSlot ? 15 : 0) -
          (b.distanceKm ?? 5);
        return scoreB - scoreA;
      });
      rankedResult = {
        recommendations: sorted.map((c) => ({
          ...c,
          recommendationScore: 78,
          scoreBreakdown: {
            expertise: 80,
            rating: Math.round((c.rating || 4) * 20),
            distance: c.distanceKm !== null ? Math.max(20, 100 - c.distanceKm * 4) : 50,
            availability: c.nextAvailableSlot ? 100 : 25,
            price: 75,
          },
          reasons: [
            `Offers ${c.matchingService.name} at ₹${c.matchingService.price}.`,
            c.nextAvailableSlot
              ? `Next live IST slot open at ${c.nextAvailableSlot}.`
              : 'Verified StyleHub studio.',
          ],
        })),
      };
    }

    if (userId && style && rankedResult.recommendations.length > 0) {
      const top = rankedResult.recommendations[0] as {
        salonId: string;
        recommendationScore: number;
        reasons: string[];
        scoreBreakdown: Record<string, unknown>;
      };
      await this.prisma.aIRecommendation.create({
        data: {
          userId,
          salonId: top.salonId,
          hairstyleId: style.id,
          recommendationScore: top.recommendationScore,
          recommendationReason: top.reasons.join(' '),
          scoreBreakdownJson: top.scoreBreakdown as Prisma.InputJsonValue,
        },
      });
    }

    return {
      recommendations: rankedResult.recommendations,
      hairstyle: style,
    };
  }

  async saveStyleResult(userId: string, input: SaveAiStyleResultInput) {
    const style = await this.prisma.hairstyle.findFirst({
      where: {
        OR: [{ id: input.hairstyleId }, { slug: input.hairstyleId }],
      },
    });
    if (!style) {
      throw new NotFoundException('Hairstyle not found');
    }

    if (input.analysisId) {
      const analysis = await this.prisma.aIAnalysis.findUnique({
        where: { id: input.analysisId },
      });
      if (!analysis || analysis.userId !== userId) {
        throw new ForbiddenException('Invalid face analysis reference');
      }
    }

    return this.prisma.aIStyleResult.create({
      data: {
        userId,
        analysisId: input.analysisId ?? null,
        hairstyleId: style.id,
        hairstyleNameSnapshot: style.name,
        sourceImageReference: input.sourceImageReference ?? null,
        generatedImageReference: input.generatedImageReference,
        jobId: input.jobId ?? null,
        providerMode: input.providerMode,
        isFavorite: input.isFavorite,
        notes: input.notes ?? null,
      },
      include: {
        hairstyle: true,
        analysis: true,
      },
    });
  }

  async listSavedStyles(userId: string) {
    return this.prisma.aIStyleResult.findMany({
      where: { userId },
      include: {
        hairstyle: true,
        analysis: true,
      },
      orderBy: { createdAt: 'desc' },
    });
  }

  async toggleStyleFavorite(userId: string, styleResultId: string) {
    const row = await this.prisma.aIStyleResult.findUnique({
      where: { id: styleResultId },
    });
    if (!row) {
      throw new NotFoundException('Saved AI style not found');
    }
    if (row.userId !== userId) {
      throw new ForbiddenException('Unauthorized');
    }
    return this.prisma.aIStyleResult.update({
      where: { id: styleResultId },
      data: { isFavorite: !row.isFavorite },
      include: { hairstyle: true },
    });
  }

  async deleteSavedStyle(userId: string, styleResultId: string) {
    const row = await this.prisma.aIStyleResult.findUnique({
      where: { id: styleResultId },
    });
    if (!row) {
      throw new NotFoundException('Saved AI style not found');
    }
    if (row.userId !== userId) {
      throw new ForbiddenException('Unauthorized to delete this AI style');
    }
    await this.prisma.aIStyleResult.delete({ where: { id: styleResultId } });
    return { deleted: true, id: styleResultId };
  }

  async chatWithAssistant(userId: string, input: AiChatRequestInput) {
    let chat;
    if (input.chatId) {
      chat = await this.prisma.aIChat.findUnique({
        where: { id: input.chatId },
        include: { messages: { orderBy: { createdAt: 'asc' }, take: 12 } },
      });
      if (!chat) throw new NotFoundException('Chat conversation not found');
      if (chat.userId !== userId) throw new ForbiddenException('Unauthorized chat access');
    } else {
      const title = input.message.slice(0, 56) + (input.message.length > 56 ? '...' : '');
      chat = await this.prisma.aIChat.create({
        data: {
          userId,
          conversationTitle: title,
        },
        include: { messages: true },
      });
    }

    await this.prisma.aIChatMessage.create({
      data: {
        chatId: chat.id,
        role: AIChatRole.USER,
        content: input.message,
      },
    });

    const { data: products } = await this.productsService.listProducts({ limit: 20 });
    const salonRecs = await this.recommendSalons(undefined, {
      hairstyleName: input.preferredHairstyle || 'Haircut',
      city: input.city || undefined,
      radiusKm: 50,
    });

    const candidates = (salonRecs.recommendations || []).slice(0, 5).map((r: any) => ({
      salonId: r.salonId,
      salonName: r.salonName,
      salonCoverImage: r.salonCoverImage ?? null,
      city: r.city,
      address: r.address,
      rating: r.rating,
      reviewCount: r.reviewCount,
      distanceKm: r.distanceKm ?? null,
      isOpenNow: r.isOpenNow,
      nextAvailableSlot: r.nextAvailableSlot ?? null,
      nextAvailableDate: r.nextAvailableDate ?? null,
      matchingService: r.matchingService,
      topWorker: r.topWorker ?? null,
    }));

    let aiReply: {
      reply: string;
      matchedProductIds: string[];
      matchedSalonIds: string[];
      providerMode: string;
      isDemoMode: boolean;
      medicalDisclaimerTriggered?: boolean;
    };

    try {
      aiReply = await this.fetchAiJson('/ai/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: input.message,
          history: (chat.messages || []).map((m) => ({
            role: m.role,
            content: m.content,
          })),
          faceShape: input.faceShape ?? undefined,
          hairType: input.hairType ?? undefined,
          hairTexture: input.hairTexture ?? undefined,
          preferredHairstyle: input.preferredHairstyle ?? undefined,
          products: products.map((p) => ({
            id: p.id,
            name: p.name,
            brand: p.brand,
            category: p.category,
            description: p.description,
            price: p.price,
            volume: p.volume,
            stock: p.stock,
            rating: p.rating,
            suitableHairTypes: p.suitableHairTypes,
            suitableHairstyles: p.suitableHairstyles,
          })),
          salons: candidates,
        }),
      });
    } catch {
      const lower = input.message.toLowerCase();
      const medical = /(alopecia|hair loss|infection|bleeding|psoriasis|medication|diagnos)/.test(
        lower,
      );
      const matchedProducts = products
        .filter((p) => p.stock > 0)
        .slice(0, 2);
      const matchedSalons = candidates.slice(0, 2);
      const reply = medical
        ? 'StyleHub AI Assistant offers cosmetic grooming tips only and cannot provide medical diagnoses. Please consult a qualified dermatologist for hair loss or scalp symptoms.'
        : `General Styling Guidance: Choose lightweight styling products suited to your hair texture and book trims every 3–5 weeks. Matching Verified Products: ${matchedProducts
            .map((p) => `${p.name} (₹${p.price})`)
            .join(', ')}.`;

      aiReply = {
        reply,
        matchedProductIds: matchedProducts.map((p) => p.id),
        matchedSalonIds: matchedSalons.map((s) => s.salonId),
        providerMode: 'grounded_fallback_demo',
        isDemoMode: true,
        medicalDisclaimerTriggered: medical,
      };
    }

    const recommendedProducts = products.filter((p) =>
      aiReply.matchedProductIds.includes(p.id),
    );
    const recommendedSalons = (salonRecs.recommendations || []).filter((s: any) =>
      aiReply.matchedSalonIds.includes(s.salonId),
    );

    const assistantMsg = await this.prisma.aIChatMessage.create({
      data: {
        chatId: chat.id,
        role: AIChatRole.ASSISTANT,
        content: aiReply.reply,
        metadataJson: {
          recommendedProducts,
          recommendedSalons,
          providerMode: aiReply.providerMode,
          isDemoMode: aiReply.isDemoMode,
        } as unknown as Prisma.InputJsonValue,
      },
    });

    await this.prisma.aIChat.update({
      where: { id: chat.id },
      data: { updatedAt: new Date() },
    });

    return {
      chatId: chat.id,
      message: {
        ...assistantMsg,
        recommendedProducts,
        recommendedSalons,
        providerMode: aiReply.providerMode,
      },
      providerMode: aiReply.providerMode,
      isDemoMode: aiReply.isDemoMode,
      medicalDisclaimerTriggered: Boolean(aiReply.medicalDisclaimerTriggered),
    };
  }

  async listMyChats(userId: string) {
    return this.prisma.aIChat.findMany({
      where: { userId },
      orderBy: { updatedAt: 'desc' },
      take: 25,
    });
  }

  async getChatById(userId: string, chatId: string) {
    const chat = await this.prisma.aIChat.findUnique({
      where: { id: chatId },
      include: {
        messages: { orderBy: { createdAt: 'asc' } },
      },
    });
    if (!chat) throw new NotFoundException('Chat not found');
    if (chat.userId !== userId) throw new ForbiddenException('Unauthorized chat access');

    return {
      ...chat,
      messages: chat.messages.map((m) => {
        const meta = (m.metadataJson as Record<string, unknown> | null) || {};
        return {
          id: m.id,
          chatId: m.chatId,
          role: m.role,
          content: m.content,
          recommendedProducts: meta.recommendedProducts ?? [],
          recommendedSalons: meta.recommendedSalons ?? [],
          providerMode: meta.providerMode ?? undefined,
          createdAt: m.createdAt.toISOString(),
        };
      }),
    };
  }

  async deleteChat(userId: string, chatId: string) {
    const chat = await this.prisma.aIChat.findUnique({ where: { id: chatId } });
    if (!chat) throw new NotFoundException('Chat not found');
    if (chat.userId !== userId) throw new ForbiddenException('Unauthorized chat deletion');
    await this.prisma.aIChat.delete({ where: { id: chatId } });
    return { deleted: true, id: chatId };
  }
}
