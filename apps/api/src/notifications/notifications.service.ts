import { Injectable, Logger, NotFoundException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { NotificationType as PrismaNotificationType } from '@prisma/client';
import { NotificationType, RegisterDeviceTokenInput } from '@stylehub/shared';
import { PrismaService } from '../prisma/prisma.service';
import { NotificationsGateway } from './notifications.gateway';

@Injectable()
export class NotificationsService {
  private readonly logger = new Logger(NotificationsService.name);
  private readonly fcmConfigured: boolean;

  constructor(
    private readonly prisma: PrismaService,
    private readonly gateway: NotificationsGateway,
    private readonly configService: ConfigService,
  ) {
    const projectId = this.configService.get<string>('FIREBASE_PROJECT_ID');
    const clientEmail = this.configService.get<string>('FIREBASE_CLIENT_EMAIL');
    const privateKey = this.configService.get<string>('FIREBASE_PRIVATE_KEY');
    this.fcmConfigured = Boolean(projectId && clientEmail && privateKey);
  }

  async notifyUser(params: {
    userId: string;
    type: NotificationType;
    title: string;
    message: string;
    bookingId?: string | null;
    salonId?: string | null;
    bookingPayload?: unknown;
  }) {
    const notification = await this.prisma.notification.create({
      data: {
        userId: params.userId,
        type: params.type as PrismaNotificationType,
        title: params.title,
        message: params.message,
        bookingId: params.bookingId ?? null,
        salonId: params.salonId ?? null,
      },
    });

    this.gateway.emitToUser(params.userId, 'notification:new', notification);

    if (params.bookingPayload) {
      this.gateway.emitToUser(params.userId, 'booking:updated', params.bookingPayload);
    }

    if (this.fcmConfigured) {
      await this.dispatchFcmStub(params.userId, params.title, params.message);
    }

    return notification;
  }

  emitBookingEventToSalon(salonId: string, bookingPayload: unknown) {
    this.gateway.emitToSalon(salonId, 'booking:updated', bookingPayload);
  }

  private async dispatchFcmStub(userId: string, title: string, message: string) {
    try {
      const tokens = await this.prisma.fcmDeviceToken.findMany({
        where: { userId },
        select: { token: true },
      });
      if (tokens.length > 0) {
        this.logger.debug(
          `FCM push queued for ${tokens.length} device(s) of user ${userId}: "${title}" - ${message}`,
        );
      }
    } catch (err) {
      this.logger.warn(`FCM dispatch skipped: ${(err as Error).message}`);
    }
  }

  async listForUser(userId: string, page = 1, limit = 20, unreadOnly = false) {
    const safePage = Math.max(page, 1);
    const safeLimit = Math.min(Math.max(limit, 1), 50);
    const skip = (safePage - 1) * safeLimit;

    const where = {
      userId,
      ...(unreadOnly ? { isRead: false } : {}),
    };

    const [items, total, unreadCount] = await this.prisma.$transaction([
      this.prisma.notification.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        skip,
        take: safeLimit,
      }),
      this.prisma.notification.count({ where }),
      this.prisma.notification.count({ where: { userId, isRead: false } }),
    ]);

    return {
      data: items,
      meta: {
        total,
        page: safePage,
        limit: safeLimit,
        totalPages: Math.ceil(total / safeLimit),
        unreadCount,
      },
    };
  }

  async getUnreadCount(userId: string) {
    const unreadCount = await this.prisma.notification.count({
      where: { userId, isRead: false },
    });
    return { unreadCount };
  }

  async markAsRead(userId: string, notificationId: string) {
    const existing = await this.prisma.notification.findUnique({
      where: { id: notificationId },
    });
    if (!existing || existing.userId !== userId) {
      throw new NotFoundException('Notification not found');
    }

    return this.prisma.notification.update({
      where: { id: notificationId },
      data: { isRead: true },
    });
  }

  async markAllAsRead(userId: string) {
    await this.prisma.notification.updateMany({
      where: { userId, isRead: false },
      data: { isRead: true },
    });
    return { markedAllRead: true };
  }

  async registerDeviceToken(userId: string, input: RegisterDeviceTokenInput) {
    return this.prisma.fcmDeviceToken.upsert({
      where: { token: input.token },
      create: {
        userId,
        token: input.token,
        platform: input.platform,
      },
      update: {
        userId,
        platform: input.platform,
      },
    });
  }
}
