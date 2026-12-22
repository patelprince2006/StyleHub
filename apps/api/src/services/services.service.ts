import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { GenderFocus as PrismaGenderFocus, VerificationStatus } from '@prisma/client';
import { CreateServiceInput, UpdateServiceInput, UserRole } from '@stylehub/shared';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class ServicesService {
  constructor(private readonly prisma: PrismaService) {}

  async listPopularServices(limit = 8) {
    const safeLimit = Math.min(Math.max(limit, 1), 24);
    return this.prisma.service.findMany({
      where: {
        isActive: true,
        salon: {
          verificationStatus: VerificationStatus.APPROVED,
          isActive: true,
        },
      },
      include: {
        salon: {
          select: {
            id: true,
            name: true,
            city: true,
            averageRating: true,
          },
        },
        _count: { select: { bookings: true } },
      },
      orderBy: [{ bookings: { _count: 'desc' } }, { createdAt: 'desc' }],
      take: safeLimit,
    });
  }

  async listBySalon(
    salonId: string,
    requester?: { id: string; role: UserRole },
    includeInactive = false,
  ) {
    const salon = await this.prisma.salon.findUnique({
      where: { id: salonId },
      select: { id: true, ownerId: true, verificationStatus: true, isActive: true },
    });

    if (!salon) {
      throw new NotFoundException('Salon not found');
    }

    const isOwnerOrAdmin =
      requester?.role === UserRole.ADMIN ||
      (requester?.role === UserRole.SALON_OWNER && salon.ownerId === requester.id);

    if (salon.verificationStatus !== VerificationStatus.APPROVED && !isOwnerOrAdmin) {
      throw new ForbiddenException('Salon services are not publicly available yet');
    }

    return this.prisma.service.findMany({
      where: {
        salonId,
        ...(includeInactive && isOwnerOrAdmin ? {} : { isActive: true }),
      },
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
    });
  }

  async createService(salonId: string, ownerId: string, input: CreateServiceInput) {
    const salon = await this.prisma.salon.findUnique({
      where: { id: salonId },
      select: { id: true, ownerId: true },
    });
    if (!salon) throw new NotFoundException('Salon not found');
    if (salon.ownerId !== ownerId) {
      throw new ForbiddenException('You can only add services to salons you own');
    }

    if (input.workerIds && input.workerIds.length > 0) {
      const validCount = await this.prisma.workerProfile.count({
        where: { id: { in: input.workerIds }, salonId },
      });
      if (validCount !== input.workerIds.length) {
        throw new BadRequestException('All assigned workers must belong to this salon');
      }
    }

    return this.prisma.service.create({
      data: {
        salonId,
        name: input.name,
        category: input.category,
        description: input.description,
        price: input.price,
        durationMinutes: input.durationMinutes,
        genderFocus: (input.genderFocus ?? 'ALL') as PrismaGenderFocus,
        image: input.image || null,
        isActive: input.isActive ?? true,
        ...(input.workerIds && input.workerIds.length > 0
          ? {
              workers: {
                create: input.workerIds.map((workerId) => ({ workerId })),
              },
            }
          : {}),
      },
      include: {
        workers: {
          include: {
            worker: {
              select: {
                id: true,
                specialization: true,
                experience: true,
                user: { select: { id: true, name: true, profileImage: true } },
              },
            },
          },
        },
      },
    });
  }

  async updateService(serviceId: string, ownerId: string, input: UpdateServiceInput) {
    const existing = await this.prisma.service.findUnique({
      where: { id: serviceId },
      include: { salon: { select: { id: true, ownerId: true } } },
    });
    if (!existing) throw new NotFoundException('Service not found');
    if (existing.salon.ownerId !== ownerId) {
      throw new ForbiddenException('You can only update services for your own salon');
    }

    if (input.workerIds) {
      const validCount = await this.prisma.workerProfile.count({
        where: { id: { in: input.workerIds }, salonId: existing.salonId },
      });
      if (validCount !== input.workerIds.length) {
        throw new BadRequestException('All assigned workers must belong to this salon');
      }
    }

    return this.prisma.$transaction(async (tx) => {
      if (input.workerIds !== undefined) {
        await tx.workerService.deleteMany({ where: { serviceId } });
        if (input.workerIds.length > 0) {
          await tx.workerService.createMany({
            data: input.workerIds.map((workerId) => ({ workerId, serviceId })),
          });
        }
      }

      return tx.service.update({
        where: { id: serviceId },
        data: {
          ...(input.name !== undefined ? { name: input.name } : {}),
          ...(input.category !== undefined ? { category: input.category } : {}),
          ...(input.description !== undefined ? { description: input.description } : {}),
          ...(input.price !== undefined ? { price: input.price } : {}),
          ...(input.durationMinutes !== undefined
            ? { durationMinutes: input.durationMinutes }
            : {}),
          ...(input.genderFocus !== undefined
            ? { genderFocus: input.genderFocus as PrismaGenderFocus }
            : {}),
          ...(input.image !== undefined ? { image: input.image || null } : {}),
          ...(input.isActive !== undefined ? { isActive: input.isActive } : {}),
        },
        include: {
          workers: {
            include: {
              worker: {
                select: {
                  id: true,
                  specialization: true,
                  experience: true,
                  user: { select: { id: true, name: true, profileImage: true } },
                },
              },
            },
          },
        },
      });
    });
  }

  async assignWorkers(serviceId: string, ownerId: string, workerIds: string[]) {
    const service = await this.prisma.service.findUnique({
      where: { id: serviceId },
      include: { salon: { select: { ownerId: true } } },
    });
    if (!service) throw new NotFoundException('Service not found');
    if (service.salon.ownerId !== ownerId) {
      throw new ForbiddenException('Unauthorized');
    }

    if (workerIds.length > 0) {
      const validCount = await this.prisma.workerProfile.count({
        where: { id: { in: workerIds }, salonId: service.salonId },
      });
      if (validCount !== workerIds.length) {
        throw new BadRequestException('All assigned workers must belong to this salon');
      }
    }

    await this.prisma.$transaction(async (tx) => {
      await tx.workerService.deleteMany({ where: { serviceId } });
      if (workerIds.length > 0) {
        await tx.workerService.createMany({
          data: workerIds.map((workerId) => ({ workerId, serviceId })),
        });
      }
    });

    return this.prisma.service.findUnique({
      where: { id: serviceId },
      include: {
        workers: {
          include: {
            worker: {
              select: {
                id: true,
                specialization: true,
                user: { select: { id: true, name: true, profileImage: true } },
              },
            },
          },
        },
      },
    });
  }

  async deleteService(serviceId: string, ownerId: string) {
    const service = await this.prisma.service.findUnique({
      where: { id: serviceId },
      include: {
        salon: { select: { ownerId: true } },
        _count: { select: { bookings: true } },
      },
    });
    if (!service) throw new NotFoundException('Service not found');
    if (service.salon.ownerId !== ownerId) {
      throw new ForbiddenException('Unauthorized');
    }

    if (
      service._count.bookings > 0 ||
      (await this.prisma.membershipPlan.count({
        where: { services: { some: { id: serviceId } } },
      })) ||
      (await this.prisma.coupon.count({ where: { services: { some: { id: serviceId } } } })) ||
      (await this.prisma.appointmentWaitlist.count({ where: { serviceId } })) ||
      (await this.prisma.queueEntry.count({ where: { serviceId } }))
    ) {
      await this.prisma.service.update({
        where: { id: serviceId },
        data: { isActive: false },
      });
      return { deleted: false, deactivated: true };
    }

    await this.prisma.service.delete({ where: { id: serviceId } });
    return { deleted: true, deactivated: false };
  }
}
