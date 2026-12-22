import { ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import {
  DayOfWeek as PrismaDayOfWeek,
  GenderFocus as PrismaGenderFocus,
  SalonOperationalStatus as PrismaSalonOperationalStatus,
  VerificationStatus,
} from '@prisma/client';
import {
  CreateSalonInput,
  getTodayIstDateString,
  UpdateSalonInput,
  UpdateSalonStatusInput,
  UserRole,
} from '@stylehub/shared';
import { AvailabilityService } from '../availability/availability.service';
import { PrismaService } from '../prisma/prisma.service';

export interface DiscoverSalonsQuery {
  search?: string;
  city?: string;
  category?: string;
  genderFocus?: string;
  minRating?: number;
  maxPrice?: number;
  openNow?: boolean;
  availableNow?: boolean;
  haircutSpecialist?: boolean;
  lat?: number;
  lng?: number;
  radiusKm?: number;
  sort?: 'nearest' | 'rating' | 'price' | 'popular';
  page?: number;
  limit?: number;
}

function haversineDistanceKm(lat1: number, lon1: number, lat2: number, lon2: number): number {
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

function normalizeCoordinates(
  lat?: number | null,
  lng?: number | null,
): { latitude: number | null; longitude: number | null } {
  if (
    typeof lat !== 'number' ||
    typeof lng !== 'number' ||
    !Number.isFinite(lat) ||
    !Number.isFinite(lng)
  ) {
    return { latitude: null, longitude: null };
  }
  // Treat (0, 0) as unset coordinates ("Null Island")
  if (lat === 0 && lng === 0) {
    return { latitude: null, longitude: null };
  }
  return { latitude: lat, longitude: lng };
}

function hasValidCoords(lat?: number | null, lng?: number | null): lat is number {
  return (
    typeof lat === 'number' &&
    typeof lng === 'number' &&
    Number.isFinite(lat) &&
    Number.isFinite(lng) &&
    !(lat === 0 && lng === 0)
  );
}

@Injectable()
export class SalonsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly availabilityService: AvailabilityService,
  ) {}

  async createSalon(ownerId: string, input: CreateSalonInput) {
    const coords = normalizeCoordinates(input.latitude, input.longitude);

    const salon = await this.prisma.salon.create({
      data: {
        ownerId,
        name: input.name,
        email: input.email,
        phone: input.phone,
        description: input.description,
        category: input.category,
        genderFocus: (input.genderFocus ?? 'ALL') as PrismaGenderFocus,
        logo: input.logo || null,
        coverImage: input.coverImage || null,
        gallery: input.gallery ?? [],
        address: input.address,
        city: input.city,
        state: input.state,
        postalCode: input.postalCode,
        latitude: coords.latitude,
        longitude: coords.longitude,
        slotIntervalMinutes: input.slotIntervalMinutes ?? 15,
        bufferMinutes: input.bufferMinutes ?? 0,
        cancellationWindowMinutes: input.cancellationWindowMinutes ?? 120,
        cancellationPolicy:
          input.cancellationPolicy ??
          'Free cancellation or reschedule up to 2 hours before appointment.',
        // Auto-approve newly registered salons so customers can immediately discover and book them.
        // Administrators can still reject or suspend salons from the Admin Dashboard.
        verificationStatus: VerificationStatus.APPROVED,
        isActive: true,
        rejectionReason: null,
        workingHours: {
          create: input.workingHours.map((wh) => ({
            dayOfWeek: wh.dayOfWeek as PrismaDayOfWeek,
            openingTime: wh.openingTime,
            closingTime: wh.closingTime,
            breakStart: wh.breakStart || null,
            breakEnd: wh.breakEnd || null,
            isClosed: wh.isClosed,
          })),
        },
      },
      include: {
        workingHours: true,
        _count: { select: { workers: true, services: true } },
      },
    });

    return salon;
  }

  async discoverSalons(query: DiscoverSalonsQuery, requesterId?: string) {
    const page = Math.max(query.page ?? 1, 1);
    const limit = Math.min(Math.max(query.limit ?? 12, 1), 50);
    const todayIst = getTodayIstDateString();

    const search = query.search?.trim();
    const where: Record<string, unknown> = {
      verificationStatus: VerificationStatus.APPROVED,
      isActive: true,
      ...(query.city ? { city: { contains: query.city.trim(), mode: 'insensitive' } } : {}),
      ...(query.category && query.category !== 'ALL' ? { category: query.category } : {}),
      ...(query.genderFocus && query.genderFocus !== 'ALL'
        ? {
            OR: [
              { genderFocus: query.genderFocus as PrismaGenderFocus },
              {
                services: {
                  some: {
                    isActive: true,
                    genderFocus: query.genderFocus as PrismaGenderFocus,
                  },
                },
              },
            ],
          }
        : {}),
      ...(query.minRating ? { averageRating: { gte: query.minRating } } : {}),
      ...(search
        ? {
            OR: [
              { name: { contains: search, mode: 'insensitive' } },
              { city: { contains: search, mode: 'insensitive' } },
              { address: { contains: search, mode: 'insensitive' } },
              { category: { contains: search, mode: 'insensitive' } },
              {
                services: {
                  some: {
                    isActive: true,
                    OR: [
                      { name: { contains: search, mode: 'insensitive' } },
                      { category: { contains: search, mode: 'insensitive' } },
                    ],
                  },
                },
              },
            ],
          }
        : {}),
    };

    const salons = await this.prisma.salon.findMany({
      where,
      include: {
        workingHours: true,
        holidays: { where: { date: todayIst } },
        services: {
          where: { isActive: true },
          orderBy: { price: 'asc' },
        },
        workers: {
          where: { user: { isActive: true } },
          select: { id: true, specialization: true },
        },
        _count: {
          select: { workers: true, services: true, bookings: true, reviews: true },
        },
      },
    });

    const favIds = new Set<string>();
    if (requesterId) {
      const favs = await this.prisma.favorite.findMany({
        where: { userId: requesterId },
        select: { salonId: true },
      });
      for (const f of favs) favIds.add(f.salonId);
    }

    const hasCoords = hasValidCoords(query.lat, query.lng);

    const enriched = await Promise.all(
      salons.map(async (salon) => {
        const openState = this.availabilityService.computeSalonOpenState(salon);
        const prices = salon.services.map((s) => s.price);
        const startingPrice = prices.length > 0 ? Math.min(...prices) : null;
        const salonHasCoords = hasValidCoords(salon.latitude, salon.longitude);
        const distanceKm =
          hasCoords && salonHasCoords
            ? haversineDistanceKm(query.lat!, query.lng!, salon.latitude!, salon.longitude!)
            : null;

        let nextAvailableSlot: string | null = null;
        if (openState.isCurrentlyOpen && salon.services.length > 0) {
          try {
            const avail = await this.availabilityService.getAvailableSlots({
              salonId: salon.id,
              date: todayIst,
              serviceId: salon.services[0].id,
            });
            nextAvailableSlot = avail.slots[0]?.startTime ?? null;
          } catch {
            nextAvailableSlot = null;
          }
        }

        return {
          ...salon,
          isCurrentlyOpen: openState.isCurrentlyOpen,
          statusLabel: openState.statusLabel,
          startingPrice,
          distanceKm,
          nextAvailableSlot,
          isFavorite: favIds.has(salon.id),
        };
      }),
    );

    const filtered = enriched.filter((salon) => {
      if (query.openNow && !salon.isCurrentlyOpen) return false;
      if (query.availableNow && !salon.nextAvailableSlot) return false;
      if (
        typeof query.maxPrice === 'number' &&
        !Number.isNaN(query.maxPrice) &&
        (salon.startingPrice === null || salon.startingPrice > query.maxPrice)
      ) {
        return false;
      }
      if (query.haircutSpecialist) {
        const hasHaircutService = salon.services.some((s) =>
          `${s.name} ${s.category}`.toLowerCase().includes('haircut'),
        );
        const hasHaircutWorker = salon.workers.some((w) =>
          w.specialization.toLowerCase().match(/haircut|barber|cut|fade|styl/),
        );
        if (!hasHaircutService && !hasHaircutWorker) return false;
      }
      if (
        hasCoords &&
        typeof query.radiusKm === 'number' &&
        !Number.isNaN(query.radiusKm) &&
        query.radiusKm > 0
      ) {
        if (salon.distanceKm === null || salon.distanceKm > query.radiusKm) {
          return false;
        }
      }
      return true;
    });

    const sortMode = query.sort ?? (hasCoords ? 'nearest' : 'rating');
    filtered.sort((a, b) => {
      if (sortMode === 'nearest' && hasCoords) {
        const da = a.distanceKm ?? Number.MAX_SAFE_INTEGER;
        const db = b.distanceKm ?? Number.MAX_SAFE_INTEGER;
        if (da !== db) return da - db;
      }
      if (sortMode === 'price') {
        const pa = a.startingPrice ?? Number.MAX_SAFE_INTEGER;
        const pb = b.startingPrice ?? Number.MAX_SAFE_INTEGER;
        if (pa !== pb) return pa - pb;
      }
      if (sortMode === 'popular') {
        const ca = a._count?.bookings ?? 0;
        const cb = b._count?.bookings ?? 0;
        if (ca !== cb) return cb - ca;
      }
      if (b.averageRating !== a.averageRating) {
        return b.averageRating - a.averageRating;
      }
      if (b.reviewCount !== a.reviewCount) {
        return b.reviewCount - a.reviewCount;
      }
      // Prefer currently open studios among equally rated salons
      if (a.isCurrentlyOpen !== b.isCurrentlyOpen) {
        return a.isCurrentlyOpen ? -1 : 1;
      }
      // Show newer salons before older unrated ones
      return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
    });

    const total = filtered.length;
    const start = (page - 1) * limit;
    const paged = filtered.slice(start, start + limit);

    return {
      data: paged,
      meta: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
      },
    };
  }

  /**
   * Nearby salon discovery: calculates Haversine distances when GPS coordinates are provided.
   * If no approved salon falls strictly within radiusKm, falls back to returning the nearest/best
   * approved salons so users never see an empty screen.
   */
  async findNearbySalons(params: {
    lat?: number;
    lng?: number;
    radiusKm?: number;
    city?: string;
    page?: number;
    limit?: number;
    requesterId?: string;
  }) {
    const hasCoords = hasValidCoords(params.lat, params.lng);
    const radiusKm =
      hasCoords && typeof params.radiusKm === 'number' && params.radiusKm > 0
        ? params.radiusKm
        : undefined;

    const primaryResult = await this.discoverSalons(
      {
        lat: hasCoords ? params.lat : undefined,
        lng: hasCoords ? params.lng : undefined,
        radiusKm,
        city: params.city,
        sort: hasCoords ? 'nearest' : 'rating',
        page: params.page ?? 1,
        limit: params.limit ?? 12,
      },
      params.requesterId,
    );

    if (hasCoords && radiusKm && primaryResult.data.length === 0) {
      const fallbackResult = await this.discoverSalons(
        {
          lat: params.lat,
          lng: params.lng,
          radiusKm: undefined,
          city: params.city,
          sort: 'nearest',
          page: params.page ?? 1,
          limit: params.limit ?? 12,
        },
        params.requesterId,
      );
      return {
        ...fallbackResult,
        meta: {
          ...fallbackResult.meta,
          radiusFallback: true,
        },
      };
    }

    return primaryResult;
  }

  async branches(ownerId: string) {
    return this.prisma.$transaction(
      async (tx) => {
        const branches = await tx.salon.findMany({
          where: { ownerId },
          select: {
            id: true,
            name: true,
            city: true,
            address: true,
            averageRating: true,
            _count: { select: { workers: true, bookings: true, services: true } },
          },
          orderBy: [{ createdAt: 'desc' }, { id: 'asc' }],
        });
        if (!branches.length) return [];
        const salonId = { in: branches.map((branch) => branch.id) };
        const bookings = await tx.booking.groupBy({
          by: ['salonId'],
          where: { salonId, status: 'COMPLETED' },
          _sum: { priceSnapshot: true },
        });
        const inventory = await tx.product.groupBy({
          by: ['salonId'],
          where: { salonId },
          _sum: { stock: true },
        });
        const orders = await tx.$queryRaw<Array<{ salonId: string; total: number }>>`
        SELECT p."salonId", SUM(i.quantity * i."unitPriceSnapshot"::numeric)::float8 AS total
        FROM "ProductOrderItem" i JOIN "Product" p ON p.id=i."productId"
        JOIN "ProductOrder" o ON o.id=i."orderId" JOIN "Salon" s ON s.id=p."salonId"
        WHERE s."ownerId"=${ownerId} AND o.status IN ('CONFIRMED','PAID','DELIVERED')
        GROUP BY p."salonId"`;
        const orderValues = new Map(orders.map((row) => [row.salonId, row.total]));
        const values = new Map(bookings.map((row) => [row.salonId, row._sum.priceSnapshot]));
        const units = new Map(inventory.map((row) => [row.salonId, row._sum.stock]));
        return branches.map((branch) => ({
          ...branch,
          orderValue: orderValues.get(branch.id) ?? 0,
          completedValue: values.get(branch.id) ?? 0,
          stock: units.get(branch.id) ?? 0,
        }));
      },
      { isolationLevel: 'RepeatableRead' },
    );
  }

  async getMySalons(ownerId: string, page = 1, limit = 10, branchId?: string) {
    const where = { ownerId, id: branchId };
    const take = Math.min(Math.max(limit, 1), 50);
    const skip = (Math.max(page, 1) - 1) * take;
    const todayIst = getTodayIstDateString();

    const [salons, total] = await this.prisma.$transaction([
      this.prisma.salon.findMany({
        where,
        include: {
          workingHours: true,
          holidays: { where: { date: { gte: todayIst } }, orderBy: { date: 'asc' } },
          _count: { select: { workers: true, services: true, bookings: true, reviews: true } },
        },
        orderBy: [{ createdAt: 'desc' }, { id: 'asc' }],
        skip,
        take,
      }),
      this.prisma.salon.count({ where }),
    ]);

    const enriched = salons.map((salon) => {
      const openState = this.availabilityService.computeSalonOpenState(salon);
      return {
        ...salon,
        isCurrentlyOpen: openState.isCurrentlyOpen,
        statusLabel: openState.statusLabel,
      };
    });

    return {
      data: enriched,
      meta: {
        total,
        page: Math.max(page, 1),
        limit: take,
        totalPages: Math.ceil(total / take),
      },
    };
  }

  async getSalonById(salonId: string, requester?: { id: string; role: UserRole }) {
    const todayIst = getTodayIstDateString();

    const salon = await this.prisma.salon.findUnique({
      where: { id: salonId },
      include: {
        owner: {
          select: { id: true, name: true, email: true, phone: true },
        },
        workingHours: true,
        holidays: {
          where: { date: { gte: todayIst } },
          orderBy: { date: 'asc' },
        },
        services: {
          where: { isActive: true },
          include: {
            workers: {
              include: {
                worker: {
                  select: {
                    id: true,
                    specialization: true,
                    experience: true,
                    averageRating: true,
                    user: {
                      select: { id: true, name: true, profileImage: true, isActive: true },
                    },
                  },
                },
              },
            },
          },
          orderBy: [{ category: 'asc' }, { price: 'asc' }],
        },
        workers: {
          where: { user: { isActive: true } },
          include: {
            user: {
              select: {
                id: true,
                name: true,
                email: true,
                phone: true,
                profileImage: true,
                isActive: true,
              },
            },
            schedules: true,
            services: {
              include: { service: true },
            },
          },
        },
        _count: {
          select: { workers: true, services: true, reviews: true, bookings: true },
        },
      },
    });

    if (!salon) {
      throw new NotFoundException('Salon not found');
    }

    const isOwner = requester?.id ? salon.ownerId === requester.id : false;
    const isAdmin = requester?.role === UserRole.ADMIN;

    let isAssignedWorker = false;
    if (requester?.role === UserRole.WORKER) {
      const worker = await this.prisma.workerProfile.findUnique({
        where: { userId: requester.id },
        select: { salonId: true },
      });
      isAssignedWorker = worker?.salonId === salon.id;
    }

    if (requester?.role === UserRole.WORKER && !isAssignedWorker) {
      throw new ForbiddenException('Workers may only access their assigned salon');
    }

    if (
      salon.verificationStatus !== VerificationStatus.APPROVED &&
      !isOwner &&
      !isAdmin &&
      !isAssignedWorker
    ) {
      throw new ForbiddenException('This salon is not yet verified for public access');
    }

    const openState = this.availabilityService.computeSalonOpenState(salon);
    const prices = salon.services?.map((s) => s.price) ?? [];
    const startingPrice = prices.length > 0 ? Math.min(...prices) : null;

    let isFavorite = false;
    if (requester?.id) {
      const fav = await this.prisma.favorite.findUnique({
        where: { userId_salonId: { userId: requester.id, salonId: salon.id } },
        select: { id: true },
      });
      isFavorite = Boolean(fav);
    }

    return {
      ...salon,
      isCurrentlyOpen: openState.isCurrentlyOpen,
      statusLabel: openState.statusLabel,
      startingPrice,
      isFavorite,
    };
  }

  async updateSalon(salonId: string, ownerId: string, input: UpdateSalonInput) {
    const existing = await this.prisma.salon.findUnique({
      where: { id: salonId },
      select: {
        id: true,
        ownerId: true,
        verificationStatus: true,
        latitude: true,
        longitude: true,
      },
    });

    if (!existing) {
      throw new NotFoundException('Salon not found');
    }

    if (existing.ownerId !== ownerId) {
      throw new ForbiddenException('You can only update salons that you own');
    }

    const shouldResetToPending = existing.verificationStatus === VerificationStatus.REJECTED;

    const updated = await this.prisma.$transaction(async (tx) => {
      if (input.workingHours && input.workingHours.length > 0) {
        for (const wh of input.workingHours) {
          await tx.salonWorkingHours.upsert({
            where: {
              salonId_dayOfWeek: {
                salonId,
                dayOfWeek: wh.dayOfWeek as PrismaDayOfWeek,
              },
            },
            create: {
              salonId,
              dayOfWeek: wh.dayOfWeek as PrismaDayOfWeek,
              openingTime: wh.openingTime,
              closingTime: wh.closingTime,
              breakStart: wh.breakStart || null,
              breakEnd: wh.breakEnd || null,
              isClosed: wh.isClosed,
            },
            update: {
              openingTime: wh.openingTime,
              closingTime: wh.closingTime,
              breakStart: wh.breakStart || null,
              breakEnd: wh.breakEnd || null,
              isClosed: wh.isClosed,
            },
          });
        }
      }

      return tx.salon.update({
        where: { id: salonId },
        data: {
          ...(input.name !== undefined ? { name: input.name } : {}),
          ...(input.email !== undefined ? { email: input.email } : {}),
          ...(input.phone !== undefined ? { phone: input.phone } : {}),
          ...(input.description !== undefined ? { description: input.description } : {}),
          ...(input.category !== undefined ? { category: input.category } : {}),
          ...(input.genderFocus !== undefined
            ? { genderFocus: input.genderFocus as PrismaGenderFocus }
            : {}),
          ...(input.logo !== undefined ? { logo: input.logo || null } : {}),
          ...(input.coverImage !== undefined ? { coverImage: input.coverImage || null } : {}),
          ...(input.gallery !== undefined ? { gallery: input.gallery } : {}),
          ...(input.address !== undefined ? { address: input.address } : {}),
          ...(input.city !== undefined ? { city: input.city } : {}),
          ...(input.state !== undefined ? { state: input.state } : {}),
          ...(input.postalCode !== undefined ? { postalCode: input.postalCode } : {}),
          ...(input.latitude !== undefined || input.longitude !== undefined
            ? normalizeCoordinates(
                input.latitude !== undefined ? input.latitude : existing.latitude,
                input.longitude !== undefined ? input.longitude : existing.longitude,
              )
            : {}),
          ...(input.slotIntervalMinutes !== undefined
            ? { slotIntervalMinutes: input.slotIntervalMinutes }
            : {}),
          ...(input.bufferMinutes !== undefined ? { bufferMinutes: input.bufferMinutes } : {}),
          ...(input.cancellationWindowMinutes !== undefined
            ? { cancellationWindowMinutes: input.cancellationWindowMinutes }
            : {}),
          ...(input.cancellationPolicy !== undefined
            ? { cancellationPolicy: input.cancellationPolicy || null }
            : {}),
          ...(shouldResetToPending
            ? {
                verificationStatus: VerificationStatus.PENDING,
                rejectionReason: null,
              }
            : {}),
        },
        include: {
          workingHours: true,
          _count: { select: { workers: true, services: true } },
        },
      });
    });

    return updated;
  }

  async updateOperationalStatus(salonId: string, ownerId: string, input: UpdateSalonStatusInput) {
    const existing = await this.prisma.salon.findUnique({
      where: { id: salonId },
      select: { id: true, ownerId: true },
    });

    if (!existing) throw new NotFoundException('Salon not found');
    if (existing.ownerId !== ownerId) {
      throw new ForbiddenException('You can only toggle status for salons you own');
    }

    const updated = await this.prisma.salon.update({
      where: { id: salonId },
      data: {
        operationalStatus: input.operationalStatus as PrismaSalonOperationalStatus,
        manualClosureReason:
          input.operationalStatus === 'OPEN' ? null : (input.manualClosureReason ?? null),
      },
      include: {
        workingHours: true,
        holidays: true,
      },
    });

    const openState = this.availabilityService.computeSalonOpenState(updated);
    return {
      ...updated,
      isCurrentlyOpen: openState.isCurrentlyOpen,
      statusLabel: openState.statusLabel,
    };
  }
}
