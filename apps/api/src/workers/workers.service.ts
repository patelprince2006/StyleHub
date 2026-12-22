import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import {
  DayOfWeek as PrismaDayOfWeek,
  UserRole as PrismaUserRole,
  VerificationStatus,
} from '@prisma/client';
import {
  CreateWorkerInput,
  DAYS_OF_WEEK_ORDER,
  UpdateWorkerInput,
  UserRole,
} from '@stylehub/shared';
import * as argon2 from 'argon2';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class WorkersService {
  constructor(private readonly prisma: PrismaService) {}

  async createWorker(ownerId: string, input: CreateWorkerInput) {
    const salon = await this.prisma.salon.findUnique({
      where: { id: input.salonId },
      include: { workingHours: true },
    });

    if (!salon) {
      throw new NotFoundException('Salon not found');
    }

    if (salon.ownerId !== ownerId) {
      throw new ForbiddenException('You can only add staff members to salons you own');
    }

    const existingUser = await this.prisma.user.findUnique({
      where: { email: input.email.toLowerCase() },
      select: { id: true },
    });

    if (existingUser) {
      throw new ConflictException('A user with this email already exists');
    }

    const passwordHash = await argon2.hash(input.password);

    const defaultSchedules = DAYS_OF_WEEK_ORDER.map((day) => {
      const wh = salon.workingHours?.find((h) => h.dayOfWeek === (day as PrismaDayOfWeek));
      return {
        dayOfWeek: day as PrismaDayOfWeek,
        startTime: wh?.openingTime || '09:30',
        endTime: wh?.closingTime || '20:00',
        breakStart: wh?.breakStart ?? null,
        breakEnd: wh?.breakEnd ?? null,
        isAvailable: wh ? !wh.isClosed : true,
      };
    });

    const worker = await this.prisma.$transaction(async (tx) => {
      const user = await tx.user.create({
        data: {
          name: input.name,
          email: input.email.toLowerCase(),
          phone: input.phone,
          passwordHash,
          role: PrismaUserRole.WORKER,
          isActive: true,
        },
      });

      return tx.workerProfile.create({
        data: {
          userId: user.id,
          salonId: salon.id,
          specialization: input.specialization,
          experience: input.experience,
          bio: input.bio ?? null,
          schedules: {
            create: defaultSchedules,
          },
        },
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
          salon: {
            select: {
              id: true,
              name: true,
              city: true,
              state: true,
              category: true,
              verificationStatus: true,
            },
          },
          schedules: true,
          leaves: true,
          services: { include: { service: true } },
        },
      });
    });

    return worker;
  }

  async listBySalonPublic(salonId: string, requester?: { id: string; role: UserRole }) {
    const salon = await this.prisma.salon.findUnique({
      where: { id: salonId },
      select: { id: true, ownerId: true, verificationStatus: true, isActive: true },
    });
    if (!salon) throw new NotFoundException('Salon not found');

    const isOwnerOrAdmin =
      requester?.role === UserRole.ADMIN ||
      (requester?.role === UserRole.SALON_OWNER && salon.ownerId === requester.id);

    if (salon.verificationStatus !== VerificationStatus.APPROVED && !isOwnerOrAdmin) {
      throw new ForbiddenException('Salon workers are not publicly available yet');
    }

    return this.prisma.workerProfile.findMany({
      where: {
        salonId,
        ...(isOwnerOrAdmin ? {} : { user: { isActive: true } }),
      },
      include: {
        user: {
          select: {
            id: true,
            name: true,
            profileImage: true,
            isActive: true,
          },
        },
        schedules: true,
        services: {
          include: {
            service: {
              select: {
                id: true,
                name: true,
                category: true,
                price: true,
                durationMinutes: true,
              },
            },
          },
        },
      },
      orderBy: [{ averageRating: 'desc' }, { experience: 'desc' }],
    });
  }

  async getMySalonWorkers(
    requester: { id: string; role: UserRole },
    options: { salonId?: string; page?: number; limit?: number; search?: string },
  ) {
    if (requester.role === UserRole.WORKER) {
      const workerProfile = await this.prisma.workerProfile.findUnique({
        where: { userId: requester.id },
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
          salon: {
            include: {
              workingHours: true,
              owner: {
                select: { id: true, name: true, email: true, phone: true },
              },
            },
          },
          schedules: true,
          leaves: { orderBy: { startDate: 'asc' } },
          services: { include: { service: true } },
        },
      });

      if (!workerProfile) {
        throw new NotFoundException('Worker assignment not found');
      }

      if (options.salonId && options.salonId !== workerProfile.salonId) {
        throw new ForbiddenException('You may only access your assigned salon');
      }

      return {
        data: {
          worker: workerProfile,
          salon: workerProfile.salon,
        },
      };
    }

    const ownedSalons = await this.prisma.salon.findMany({
      where: { ownerId: requester.id },
      select: { id: true },
    });
    const ownedIds = ownedSalons.map((s) => s.id);

    if (options.salonId && !ownedIds.includes(options.salonId)) {
      throw new ForbiddenException('You do not own the requested salon');
    }

    const targetSalonIds = options.salonId ? [options.salonId] : ownedIds;
    const page = Math.max(options.page ?? 1, 1);
    const limit = Math.min(Math.max(options.limit ?? 20, 1), 50);
    const skip = (page - 1) * limit;

    if (targetSalonIds.length === 0) {
      return {
        data: [],
        meta: { total: 0, page, limit, totalPages: 0 },
      };
    }

    const where = {
      salonId: { in: targetSalonIds },
      ...(options.search
        ? {
            OR: [
              { specialization: { contains: options.search, mode: 'insensitive' as const } },
              { user: { name: { contains: options.search, mode: 'insensitive' as const } } },
              { user: { email: { contains: options.search, mode: 'insensitive' as const } } },
            ],
          }
        : {}),
    };

    const [workers, total] = await this.prisma.$transaction([
      this.prisma.workerProfile.findMany({
        where,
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
          salon: {
            select: {
              id: true,
              name: true,
              city: true,
              verificationStatus: true,
            },
          },
          schedules: true,
          leaves: { orderBy: { startDate: 'asc' } },
          services: { include: { service: true } },
        },
        orderBy: { createdAt: 'desc' },
        skip,
        take: limit,
      }),
      this.prisma.workerProfile.count({ where }),
    ]);

    return {
      data: workers,
      meta: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
      },
    };
  }

  async updateWorker(
    workerId: string,
    requester: { id: string; role: UserRole },
    input: UpdateWorkerInput,
  ) {
    const worker = await this.prisma.workerProfile.findUnique({
      where: { id: workerId },
      include: {
        salon: { select: { ownerId: true } },
      },
    });

    if (!worker) {
      throw new NotFoundException('Worker profile not found');
    }

    const isOwner =
      requester.role === UserRole.SALON_OWNER && worker.salon.ownerId === requester.id;
    const isSelf = requester.role === UserRole.WORKER && worker.userId === requester.id;

    if (!isOwner && !isSelf) {
      throw new ForbiddenException('You are not authorized to update this worker profile');
    }

    if (!isOwner && input.isActive !== undefined) {
      throw new ForbiddenException('Only the salon owner can change worker account status');
    }

    return this.prisma.$transaction(async (tx) => {
      if (
        input.name !== undefined ||
        input.phone !== undefined ||
        (isOwner && input.isActive !== undefined)
      ) {
        await tx.user.update({
          where: { id: worker.userId },
          data: {
            ...(input.name !== undefined ? { name: input.name } : {}),
            ...(input.phone !== undefined ? { phone: input.phone } : {}),
            ...(isOwner && input.isActive !== undefined ? { isActive: input.isActive } : {}),
          },
        });
      }

      return tx.workerProfile.update({
        where: { id: workerId },
        data: {
          ...(input.specialization !== undefined ? { specialization: input.specialization } : {}),
          ...(input.experience !== undefined ? { experience: input.experience } : {}),
          ...(input.bio !== undefined ? { bio: input.bio } : {}),
        },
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
          salon: {
            select: {
              id: true,
              name: true,
              city: true,
              state: true,
              category: true,
              verificationStatus: true,
            },
          },
          schedules: true,
          leaves: true,
          services: { include: { service: true } },
        },
      });
    });
  }

  async assignServices(workerId: string, ownerId: string, serviceIds: string[]) {
    const worker = await this.prisma.workerProfile.findUnique({
      where: { id: workerId },
      include: { salon: { select: { ownerId: true } } },
    });
    if (!worker) throw new NotFoundException('Worker not found');
    if (worker.salon.ownerId !== ownerId) {
      throw new ForbiddenException('Unauthorized');
    }

    if (serviceIds.length > 0) {
      const validCount = await this.prisma.service.count({
        where: { id: { in: serviceIds }, salonId: worker.salonId },
      });
      if (validCount !== serviceIds.length) {
        throw new BadRequestException('All services must belong to the worker salon');
      }
    }

    await this.prisma.$transaction(async (tx) => {
      await tx.workerService.deleteMany({ where: { workerId } });
      if (serviceIds.length > 0) {
        await tx.workerService.createMany({
          data: serviceIds.map((serviceId) => ({ workerId, serviceId })),
        });
      }
    });

    return this.prisma.workerProfile.findUnique({
      where: { id: workerId },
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
        services: { include: { service: true } },
        schedules: true,
        leaves: true,
      },
    });
  }

  async removeWorker(workerId: string, ownerId: string) {
    const worker = await this.prisma.workerProfile.findUnique({
      where: { id: workerId },
      include: {
        salon: { select: { ownerId: true } },
        _count: { select: { bookings: true } },
      },
    });
    if (!worker) throw new NotFoundException('Worker not found');
    if (worker.salon.ownerId !== ownerId) {
      throw new ForbiddenException('You can only remove staff from your own salon');
    }

    if (
      worker._count.bookings > 0 ||
      (await this.prisma.workerPortfolio.count({ where: { workerId } })) ||
      (await this.prisma.queueEntry.count({ where: { workerId } })) ||
      (await this.prisma.staffAttendance.count({ where: { workerId } })) ||
      (await this.prisma.workerLeave.count({ where: { workerId } }))
    ) {
      await this.prisma.user.update({
        where: { id: worker.userId },
        data: { isActive: false },
      });
      return { removed: false, deactivated: true };
    }

    await this.prisma.user.delete({ where: { id: worker.userId } });
    return { removed: true, deactivated: false };
  }
}
