import {
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { DayOfWeek as PrismaDayOfWeek, VerificationStatus } from '@prisma/client';
import {
  CreateSalonInput,
  UpdateSalonInput,
  UserRole,
} from '@stylehub/shared';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class SalonsService {
  constructor(private readonly prisma: PrismaService) {}

  async createSalon(ownerId: string, input: CreateSalonInput) {
    const salon = await this.prisma.salon.create({
      data: {
        ownerId,
        name: input.name,
        email: input.email,
        phone: input.phone,
        description: input.description,
        category: input.category,
        logo: input.logo || null,
        coverImage: input.coverImage || null,
        address: input.address,
        city: input.city,
        state: input.state,
        postalCode: input.postalCode,
        latitude: input.latitude ?? null,
        longitude: input.longitude ?? null,
        // Always start as PENDING regardless of client input
        verificationStatus: VerificationStatus.PENDING,
        rejectionReason: null,
        workingHours: {
          create: input.workingHours.map((wh) => ({
            dayOfWeek: wh.dayOfWeek as PrismaDayOfWeek,
            openingTime: wh.openingTime,
            closingTime: wh.closingTime,
            isClosed: wh.isClosed,
          })),
        },
      },
      include: {
        workingHours: true,
        _count: { select: { workers: true } },
      },
    });

    return salon;
  }

  async getMySalons(ownerId: string, page = 1, limit = 10) {
    const take = Math.min(Math.max(limit, 1), 50);
    const skip = (Math.max(page, 1) - 1) * take;

    const [salons, total] = await this.prisma.$transaction([
      this.prisma.salon.findMany({
        where: { ownerId },
        include: {
          workingHours: true,
          _count: { select: { workers: true } },
        },
        orderBy: { createdAt: 'desc' },
        skip,
        take,
      }),
      this.prisma.salon.count({ where: { ownerId } }),
    ]);

    return {
      data: salons,
      meta: {
        total,
        page: Math.max(page, 1),
        limit: take,
        totalPages: Math.ceil(total / take),
      },
    };
  }

  async getSalonById(salonId: string, requester: { id: string; role: UserRole }) {
    const salon = await this.prisma.salon.findUnique({
      where: { id: salonId },
      include: {
        owner: {
          select: { id: true, name: true, email: true, phone: true },
        },
        workingHours: true,
        _count: { select: { workers: true } },
      },
    });

    if (!salon) {
      throw new NotFoundException('Salon not found');
    }

    const isOwner = salon.ownerId === requester.id;
    const isAdmin = requester.role === UserRole.ADMIN;

    let isAssignedWorker = false;
    if (requester.role === UserRole.WORKER) {
      const worker = await this.prisma.workerProfile.findUnique({
        where: { userId: requester.id },
        select: { salonId: true },
      });
      isAssignedWorker = worker?.salonId === salon.id;
    }

    if (requester.role === UserRole.WORKER && !isAssignedWorker) {
      throw new ForbiddenException('Workers may only access their assigned salon');
    }

    if (
      salon.verificationStatus !== VerificationStatus.APPROVED &&
      !isOwner &&
      !isAdmin &&
      !isAssignedWorker
    ) {
      throw new ForbiddenException(
        'This salon is not yet verified for public access',
      );
    }

    return salon;
  }

  async updateSalon(salonId: string, ownerId: string, input: UpdateSalonInput) {
    const existing = await this.prisma.salon.findUnique({
      where: { id: salonId },
      select: { id: true, ownerId: true, verificationStatus: true },
    });

    if (!existing) {
      throw new NotFoundException('Salon not found');
    }

    if (existing.ownerId !== ownerId) {
      throw new ForbiddenException('You can only update salons that you own');
    }

    const shouldResetToPending =
      existing.verificationStatus === VerificationStatus.REJECTED;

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
              isClosed: wh.isClosed,
            },
            update: {
              openingTime: wh.openingTime,
              closingTime: wh.closingTime,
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
          ...(input.logo !== undefined ? { logo: input.logo || null } : {}),
          ...(input.coverImage !== undefined
            ? { coverImage: input.coverImage || null }
            : {}),
          ...(input.address !== undefined ? { address: input.address } : {}),
          ...(input.city !== undefined ? { city: input.city } : {}),
          ...(input.state !== undefined ? { state: input.state } : {}),
          ...(input.postalCode !== undefined ? { postalCode: input.postalCode } : {}),
          ...(input.latitude !== undefined ? { latitude: input.latitude } : {}),
          ...(input.longitude !== undefined ? { longitude: input.longitude } : {}),
          ...(shouldResetToPending
            ? {
                verificationStatus: VerificationStatus.PENDING,
                rejectionReason: null,
              }
            : {}),
        },
        include: {
          workingHours: true,
          _count: { select: { workers: true } },
        },
      });
    });

    return updated;
  }
}
