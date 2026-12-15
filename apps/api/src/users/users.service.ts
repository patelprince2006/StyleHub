import { Injectable, NotFoundException } from '@nestjs/common';
import { UpdateProfileInput, UserRole } from '@stylehub/shared';
import { USER_SAFE_SELECT } from '../auth/auth.service';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class UsersService {
  constructor(private readonly prisma: PrismaService) {}

  async getProfile(userId: string) {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      select: {
        ...USER_SAFE_SELECT,
        workerProfile: {
          include: {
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
        },
      },
    });

    if (!user) {
      throw new NotFoundException('User profile not found');
    }

    return user;
  }

  async updateProfile(userId: string, userRole: UserRole, input: UpdateProfileInput) {
    const existing = await this.prisma.user.findUnique({
      where: { id: userId },
      select: { id: true, role: true },
    });

    if (!existing) {
      throw new NotFoundException('User not found');
    }

    const hasAddressFields =
      input.address !== undefined ||
      input.city !== undefined ||
      input.state !== undefined ||
      input.postalCode !== undefined ||
      input.latitude !== undefined ||
      input.longitude !== undefined;

    const updatedUser = await this.prisma.$transaction(async (tx) => {
      await tx.user.update({
        where: { id: userId },
        data: {
          ...(input.name !== undefined ? { name: input.name } : {}),
          ...(input.phone !== undefined ? { phone: input.phone } : {}),
          ...(input.profileImage !== undefined
            ? { profileImage: input.profileImage || null }
            : {}),
        },
      });

      if (hasAddressFields && userRole === UserRole.CUSTOMER) {
        await tx.customerProfile.upsert({
          where: { userId },
          create: {
            userId,
            address: input.address ?? null,
            city: input.city ?? null,
            state: input.state ?? null,
            postalCode: input.postalCode ?? null,
            latitude: input.latitude ?? null,
            longitude: input.longitude ?? null,
          },
          update: {
            ...(input.address !== undefined ? { address: input.address } : {}),
            ...(input.city !== undefined ? { city: input.city } : {}),
            ...(input.state !== undefined ? { state: input.state } : {}),
            ...(input.postalCode !== undefined ? { postalCode: input.postalCode } : {}),
            ...(input.latitude !== undefined ? { latitude: input.latitude } : {}),
            ...(input.longitude !== undefined ? { longitude: input.longitude } : {}),
          },
        });
      }

      return tx.user.findUnique({
        where: { id: userId },
        select: USER_SAFE_SELECT,
      });
    });

    return updatedUser;
  }
}
