import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { Prisma, UserRole as PrismaUserRole, VerificationStatus } from '@prisma/client';
import { USER_SAFE_SELECT } from '../auth/auth.service';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class AdminService {
  constructor(private readonly prisma: PrismaService) {}

  async business() {
    const now = new Date();
    const [active, appointments, orders, memberships, flagged, tickets, campaigns, activity] =
      await this.prisma.$transaction([
        this.prisma.salon.count({ where: { verificationStatus: 'APPROVED', isActive: true } }),
        this.prisma.booking.count(),
        this.prisma.productOrder.count(),
        this.prisma.customerMembership.count({
          where: { status: 'ACTIVE', startsAt: { lte: now }, expiresAt: { gt: now } },
        }),
        this.prisma.customerMembership.count({ where: { status: 'SUSPENDED' } }),
        this.prisma.supportTicket.count({ where: { status: { notIn: ['CLOSED', 'RESOLVED'] } } }),
        this.prisma.coupon.findMany({
          take: 100,
          orderBy: { updatedAt: 'desc' },
          select: {
            id: true,
            code: true,
            active: true,
            salon: { select: { name: true } },
            _count: { select: { uses: true } },
          },
        }),
        this.prisma.adminActivity.findMany({
          take: 30,
          orderBy: { createdAt: 'desc' },
          select: { id: true, description: true, createdAt: true },
        }),
      ]);
    return {
      metrics: {
        'Active locations': active,
        Appointments: appointments,
        'Product orders': orders,
        'Active memberships': memberships,
        'Suspended terms': flagged,
        'Unresolved tickets': tickets,
      },
      campaigns,
      activity,
    };
  }
  async disableCampaign(id: string, adminId: string) {
    return this.prisma.$transaction(async (tx) => {
      const c = await tx.coupon.update({ where: { id, active: true }, data: { active: false } });
      return tx.adminActivity.create({
        data: {
          action: 'CAMPAIGN_DISABLED',
          adminId,
          description: 'Disabled ' + c.code + ' at location ' + c.salonId,
        },
      });
    });
  }

  async getDashboard() {
    const [
      totalUsers,
      totalCustomers,
      totalOwners,
      totalWorkers,
      totalSalons,
      pendingSalons,
      approvedSalons,
      rejectedSalons,
      suspendedSalons,
      recentUsers,
      recentSalons,
      recentActivity,
    ] = await this.prisma.$transaction([
      this.prisma.user.count(),
      this.prisma.user.count({ where: { role: PrismaUserRole.CUSTOMER } }),
      this.prisma.user.count({ where: { role: PrismaUserRole.SALON_OWNER } }),
      this.prisma.user.count({ where: { role: PrismaUserRole.WORKER } }),
      this.prisma.salon.count(),
      this.prisma.salon.count({
        where: { verificationStatus: VerificationStatus.PENDING },
      }),
      this.prisma.salon.count({
        where: { verificationStatus: VerificationStatus.APPROVED },
      }),
      this.prisma.salon.count({
        where: { verificationStatus: VerificationStatus.REJECTED },
      }),
      this.prisma.salon.count({
        where: { verificationStatus: VerificationStatus.SUSPENDED },
      }),
      this.prisma.user.findMany({
        select: USER_SAFE_SELECT,
        orderBy: { createdAt: 'desc' },
        take: 6,
      }),
      this.prisma.salon.findMany({
        include: {
          owner: { select: { id: true, name: true, email: true, phone: true } },
          _count: { select: { workers: true } },
        },
        orderBy: { createdAt: 'desc' },
        take: 6,
      }),
      this.prisma.adminActivity.findMany({
        include: {
          admin: { select: { id: true, name: true, email: true } },
        },
        orderBy: { createdAt: 'desc' },
        take: 10,
      }),
    ]);

    return {
      stats: {
        totalUsers,
        totalCustomers,
        totalOwners,
        totalWorkers,
        totalSalons,
        pendingSalons,
        approvedSalons,
        rejectedSalons,
        suspendedSalons,
      },
      recentUsers,
      recentSalons,
      recentActivity,
    };
  }

  async getSalons(query: {
    status?: VerificationStatus;
    category?: string;
    search?: string;
    page?: number;
    limit?: number;
  }) {
    const page = Math.max(query.page ?? 1, 1);
    const limit = Math.min(Math.max(query.limit ?? 15, 1), 50);
    const skip = (page - 1) * limit;

    const where: Prisma.SalonWhereInput = {
      ...(query.status ? { verificationStatus: query.status } : {}),
      ...(query.category ? { category: query.category } : {}),
      ...(query.search
        ? {
            OR: [
              { name: { contains: query.search, mode: 'insensitive' } },
              { city: { contains: query.search, mode: 'insensitive' } },
              { email: { contains: query.search, mode: 'insensitive' } },
              { owner: { name: { contains: query.search, mode: 'insensitive' } } },
            ],
          }
        : {}),
    };

    const [salons, total] = await this.prisma.$transaction([
      this.prisma.salon.findMany({
        where,
        include: {
          owner: { select: { id: true, name: true, email: true, phone: true } },
          workingHours: true,
          _count: { select: { workers: true } },
        },
        orderBy: { createdAt: 'desc' },
        skip,
        take: limit,
      }),
      this.prisma.salon.count({ where }),
    ]);

    return {
      data: salons,
      meta: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
      },
    };
  }

  async getUsers(query: {
    role?: PrismaUserRole;
    isActive?: boolean;
    search?: string;
    page?: number;
    limit?: number;
  }) {
    const page = Math.max(query.page ?? 1, 1);
    const limit = Math.min(Math.max(query.limit ?? 15, 1), 50);
    const skip = (page - 1) * limit;

    const where: Prisma.UserWhereInput = {
      ...(query.role ? { role: query.role } : {}),
      ...(query.isActive !== undefined ? { isActive: query.isActive } : {}),
      ...(query.search
        ? {
            OR: [
              { name: { contains: query.search, mode: 'insensitive' } },
              { email: { contains: query.search, mode: 'insensitive' } },
              { phone: { contains: query.search, mode: 'insensitive' } },
            ],
          }
        : {}),
    };

    const [users, total] = await this.prisma.$transaction([
      this.prisma.user.findMany({
        where,
        select: USER_SAFE_SELECT,
        orderBy: { createdAt: 'desc' },
        skip,
        take: limit,
      }),
      this.prisma.user.count({ where }),
    ]);

    return {
      data: users,
      meta: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
      },
    };
  }

  async approveSalon(salonId: string, adminId: string) {
    const salon = await this.prisma.salon.findUnique({ where: { id: salonId } });
    if (!salon) {
      throw new NotFoundException('Salon not found');
    }

    const updated = await this.prisma.$transaction(async (tx) => {
      const result = await tx.salon.update({
        where: { id: salonId },
        data: {
          verificationStatus: VerificationStatus.APPROVED,
          rejectionReason: null,
          isActive: true,
        },
        include: {
          owner: { select: { id: true, name: true, email: true, phone: true } },
          workingHours: true,
          _count: { select: { workers: true } },
        },
      });

      await tx.adminActivity.create({
        data: {
          adminId,
          action: 'SALON_APPROVED',
          description: `Approved salon "${salon.name}" (${salon.city}, ${salon.state}).`,
        },
      });

      return result;
    });

    return updated;
  }

  async rejectSalon(salonId: string, adminId: string, reason: string) {
    const salon = await this.prisma.salon.findUnique({ where: { id: salonId } });
    if (!salon) {
      throw new NotFoundException('Salon not found');
    }

    const updated = await this.prisma.$transaction(async (tx) => {
      const result = await tx.salon.update({
        where: { id: salonId },
        data: {
          verificationStatus: VerificationStatus.REJECTED,
          rejectionReason: reason,
        },
        include: {
          owner: { select: { id: true, name: true, email: true, phone: true } },
          workingHours: true,
          _count: { select: { workers: true } },
        },
      });

      await tx.adminActivity.create({
        data: {
          adminId,
          action: 'SALON_REJECTED',
          description: `Rejected salon "${salon.name}". Reason: ${reason}`,
        },
      });

      return result;
    });

    return updated;
  }

  async suspendSalon(salonId: string, adminId: string, reason?: string) {
    const salon = await this.prisma.salon.findUnique({ where: { id: salonId } });
    if (!salon) {
      throw new NotFoundException('Salon not found');
    }

    const suspensionNote = reason || 'Suspended by administrator during compliance review';

    const updated = await this.prisma.$transaction(async (tx) => {
      const result = await tx.salon.update({
        where: { id: salonId },
        data: {
          verificationStatus: VerificationStatus.SUSPENDED,
          rejectionReason: suspensionNote,
          isActive: false,
        },
        include: {
          owner: { select: { id: true, name: true, email: true, phone: true } },
          workingHours: true,
          _count: { select: { workers: true } },
        },
      });

      await tx.adminActivity.create({
        data: {
          adminId,
          action: 'SALON_SUSPENDED',
          description: `Suspended salon "${salon.name}". Reason: ${suspensionNote}`,
        },
      });

      return result;
    });

    return updated;
  }

  async toggleUserStatus(userId: string, adminId: string, isActive: boolean) {
    if (userId === adminId && !isActive) {
      throw new BadRequestException('Administrators cannot deactivate their own account');
    }

    const target = await this.prisma.user.findUnique({ where: { id: userId } });
    if (!target) {
      throw new NotFoundException('User not found');
    }

    const updated = await this.prisma.$transaction(async (tx) => {
      const user = await tx.user.update({
        where: { id: userId },
        data: { isActive },
        select: USER_SAFE_SELECT,
      });

      await tx.adminActivity.create({
        data: {
          adminId,
          action: isActive ? 'USER_ACTIVATED' : 'USER_DEACTIVATED',
          description: `${isActive ? 'Activated' : 'Deactivated'} user account ${target.email} (${target.role}).`,
        },
      });

      return user;
    });

    return updated;
  }
}
