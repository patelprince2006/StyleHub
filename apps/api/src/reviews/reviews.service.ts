import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { BookingStatus, VerificationStatus } from '@prisma/client';
import { CreateReviewInput } from '@stylehub/shared';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class ReviewsService {
  constructor(private readonly prisma: PrismaService) {}

  async listBySalon(salonId: string, page = 1, limit = 10) {
    const safePage = Math.max(page, 1);
    const safeLimit = Math.min(Math.max(limit, 1), 50);
    const skip = (safePage - 1) * safeLimit;

    const [items, total] = await this.prisma.$transaction([
      this.prisma.review.findMany({
        where: { salonId },
        include: {
          customer: {
            select: { id: true, name: true, profileImage: true },
          },
          worker: {
            select: {
              id: true,
              specialization: true,
              user: { select: { id: true, name: true } },
            },
          },
        },
        orderBy: { createdAt: 'desc' },
        skip,
        take: safeLimit,
      }),
      this.prisma.review.count({ where: { salonId } }),
    ]);

    return {
      data: items,
      meta: {
        total,
        page: safePage,
        limit: safeLimit,
        totalPages: Math.ceil(total / safeLimit),
      },
    };
  }

  async createReview(customerId: string, input: CreateReviewInput) {
    const salon = await this.prisma.salon.findUnique({
      where: { id: input.salonId },
      select: { id: true, verificationStatus: true, isActive: true },
    });
    if (!salon || !salon.isActive) {
      throw new NotFoundException('Salon not found');
    }
    if (salon.verificationStatus !== VerificationStatus.APPROVED) {
      throw new ForbiddenException('Only approved salons can receive reviews');
    }

    let resolvedWorkerId = input.workerId ?? null;

    if (input.bookingId) {
      const booking = await this.prisma.booking.findUnique({
        where: { id: input.bookingId },
        include: { review: true },
      });
      if (!booking || booking.customerId !== customerId) {
        throw new ForbiddenException('You can only review your own completed bookings');
      }
      if (booking.salonId !== input.salonId) {
        throw new BadRequestException('Booking does not belong to this salon');
      }
      if (booking.status !== BookingStatus.COMPLETED) {
        throw new BadRequestException('Only completed appointments can be reviewed');
      }
      if (booking.review) {
        throw new ConflictException('A review has already been submitted for this booking');
      }
      resolvedWorkerId = resolvedWorkerId || booking.workerId;
    }

    return this.prisma.$transaction(async (tx) => {
      const review = await tx.review.create({
        data: {
          salonId: input.salonId,
          customerId,
          workerId: resolvedWorkerId,
          bookingId: input.bookingId ?? null,
          rating: input.rating,
          comment: input.comment,
        },
        include: {
          customer: {
            select: { id: true, name: true, profileImage: true },
          },
          worker: {
            select: {
              id: true,
              specialization: true,
              user: { select: { id: true, name: true } },
            },
          },
        },
      });

      const salonReviews = await tx.review.findMany({
        where: { salonId: input.salonId },
        select: { rating: true },
      });
      const salonAvg =
        salonReviews.reduce((sum, r) => sum + r.rating, 0) /
        Math.max(salonReviews.length, 1);

      await tx.salon.update({
        where: { id: input.salonId },
        data: {
          averageRating: Math.round(salonAvg * 100) / 100,
          reviewCount: salonReviews.length,
        },
      });

      if (resolvedWorkerId) {
        const workerReviews = await tx.review.findMany({
          where: { workerId: resolvedWorkerId },
          select: { rating: true },
        });
        const workerAvg =
          workerReviews.reduce((sum, r) => sum + r.rating, 0) /
          Math.max(workerReviews.length, 1);
        await tx.workerProfile.update({
          where: { id: resolvedWorkerId },
          data: {
            averageRating: Math.round(workerAvg * 100) / 100,
            reviewCount: workerReviews.length,
          },
        });
      }

      return review;
    });
  }
}
