import {
  Injectable,
  Logger,
  OnModuleInit,
  OnModuleDestroy,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Prisma } from '@prisma/client';
import { getTodayIstDateString } from '@stylehub/shared';
import { PrismaService } from '../prisma/prisma.service';
import { NotificationsGateway } from './notifications.gateway';
import { balance } from '../loyalty/loyalty.module';

@Injectable()
export class RemindersService implements OnModuleInit, OnModuleDestroy {
  private logger = new Logger(RemindersService.name);
  private timer?: NodeJS.Timeout;
  private stopped = false;
  constructor(
    private db: PrismaService,
    private config: ConfigService,
    private gateway: NotificationsGateway,
  ) {}
  onModuleInit() {
    if (this.config.get('REMINDERS_ENABLED') === 'true') void this.run();
  }
  onModuleDestroy() {
    this.stopped = true;
    clearTimeout(this.timer);
  }
  private async run(attempt = 0) {
    if (this.stopped) return;
    let next = 0;
    try {
      await this.collect(new Date());
    } catch {
      next = attempt + 1;
      this.logger.error({ event: 'reminder_scan_failed', attempt: next });
      if (next >= 4) next = 0;
    }
    if (!this.stopped)
      this.timer = setTimeout(
        () => void this.run(next),
        next ? 5000 * 2 ** next : 300000,
      );
  }
  async collect(now: Date) {
    const inDays = (n: number) => new Date(+now + n * 86400000);
    const event: Prisma.NotificationCreateManyInput[] = [];
    const [bookings, terms, batches, accounts] = await Promise.all([
      this.db.booking.findMany({
        where: {
          status: 'ACCEPTED',
          startTimeUtc: { gt: now, lte: inDays(1) },
        },
        select: {
          id: true,
          startTimeUtc: true,
          bookingDate: true,
          startTimeLocal: true,
          customerId: true,
          salonId: true,
          serviceNameSnapshot: true,
        },
      }),
      this.db.customerMembership.findMany({
        where: { status: 'ACTIVE', expiresAt: { gt: now, lte: inDays(7) } },
        select: {
          id: true,
          customerId: true,
          plan: { select: { salonId: true, name: true } },
        },
      }),
      this.db.inventoryBatch.findMany({
        where: {
          expires: {
            gte: getTodayIstDateString(now),
            lte: getTodayIstDateString(inDays(14)),
          },
        },
        select: {
          id: true,
          batch: true,
          expires: true,
          supplier: {
            select: { salon: { select: { id: true, ownerId: true } } },
          },
        },
      }),
      this.db.loyaltyAccount.findMany({
        where: {
          ledger: { some: { expiresAt: { gt: now, lte: inDays(30) } } },
        },
        include: { ledger: { orderBy: [{ createdAt: 'asc' }, { id: 'asc' }] } },
      }),
    ]);
    for (const b of bookings)
      event.push({
        userId: b.customerId,
        salonId: b.salonId,
        bookingId: b.id,
        eventKey: 'visit:' + b.id + ':' + b.startTimeUtc.toISOString(),
        type: 'BOOKING_REMINDER',
        title: 'Appointment reminder',
        message:
          b.serviceNameSnapshot +
          ' on ' +
          b.bookingDate +
          ' at ' +
          b.startTimeLocal +
          ' IST',
      });
    for (const m of terms)
      event.push({
        userId: m.customerId,
        salonId: m.plan.salonId,
        eventKey: 'term:' + m.id,
        type: 'SYSTEM',
        title: 'Membership ending',
        message: m.plan.name + ' expires within a week.',
      });
    for (const b of batches)
      event.push({
        userId: b.supplier.salon.ownerId,
        salonId: b.supplier.salon.id,
        eventKey: 'batch:' + b.id,
        type: 'SYSTEM',
        title: 'Check remaining inventory',
        message: 'Batch ' + b.batch + ' expires on ' + b.expires,
      });
    for (const a of accounts) {
      const { expiring } = balance(a.ledger, now);
      if (expiring)
        event.push({
          userId: a.customerId,
          salonId: a.salonId,
          eventKey:
            'points:' + a.id + ':' + getTodayIstDateString(now).slice(0, 7),
          type: 'SYSTEM',
          title: 'Rewards expiring',
          message: expiring + ' points expire in the next 30 days.',
        });
    }
    if (!event.length) return 0;
    const rows = await this.db.notification.createManyAndReturn({
      data: event,
      skipDuplicates: true,
    });
    for (const row of rows)
      this.gateway.emitToUser(row.userId, 'notification:new', row);
    return rows.length;
  }
}
