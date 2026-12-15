import {
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { UserRole as PrismaUserRole } from '@prisma/client';
import {
  CreateWorkerInput,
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
      select: { id: true, ownerId: true, name: true },
    });

    if (!salon) {
      throw new NotFoundException('Salon not found');
    }

    if (salon.ownerId !== ownerId) {
      throw new ForbiddenException(
        'You can only add staff members to salons you own',
      );
    }

    const existingUser = await this.prisma.user.findUnique({
      where: { email: input.email.toLowerCase() },
      select: { id: true },
    });

    if (existingUser) {
      throw new ConflictException('A user with this email already exists');
    }

    const passwordHash = await argon2.hash(input.password);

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
        },
      });
    });

    return worker;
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
        },
      });

      if (!workerProfile) {
        throw new NotFoundException('Worker assignment not found');
      }

      // Workers can strictly only access their assigned salon info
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

    // SALON_OWNER path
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
      requester.role === UserRole.SALON_OWNER &&
      worker.salon.ownerId === requester.id;
    const isSelf =
      requester.role === UserRole.WORKER && worker.userId === requester.id;

    if (!isOwner && !isSelf) {
      throw new ForbiddenException('You are not authorized to update this worker profile');
    }

    // Only salon owners may activate/deactivate worker accounts
    if (!isOwner && input.isActive !== undefined) {
      throw new ForbiddenException('Only the salon owner can change worker account status');
    }

    const updated = await this.prisma.$transaction(async (tx) => {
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
            ...(isOwner && input.isActive !== undefined
              ? { isActive: input.isActive }
              : {}),
          },
        });
      }

      return tx.workerProfile.update({
        where: { id: workerId },
        data: {
          ...(input.specialization !== undefined
            ? { specialization: input.specialization }
            : {}),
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
        },
      });
    });

    return updated;
  }
}
