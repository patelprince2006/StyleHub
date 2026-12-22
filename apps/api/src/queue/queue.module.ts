import {
  Body,
  ConflictException,
  Controller,
  ForbiddenException,
  Get,
  Module,
  Param,
  Post,
  BadRequestException,
  Injectable,
} from '@nestjs/common';
import { ApiBearerAuth, ApiTags, ApiOperation } from '@nestjs/swagger';
import { Prisma, QueueStatus, DayOfWeek } from '@prisma/client';
import { utcToIstParts, UserRole, timeStringToMinutes as min } from '@stylehub/shared';
import { z } from 'zod';
import { CurrentUser, RequestUser } from '../common/decorators/current-user.decorator';
import { Roles } from '../common/decorators/roles.decorator';
import { ZodValidationPipe } from '../common/pipes/zod-validation.pipe';
import { PrismaService } from '../prisma/prisma.service';
import { NotificationsGateway } from '../notifications/notifications.gateway';
import { branchRole } from '../salons/operations.controller';
import { Lane, plan } from './plan';

const action = z.discriminatedUnion('kind', [
  z
    .object({
      kind: z.literal('join'),
      serviceId: z.string().min(1),
      guest: z.string().trim().min(1).max(60).optional(),
    })
    .strict(),
  z.object({ kind: z.literal('pause'), paused: z.boolean() }).strict(),
  z
    .object({
      kind: z.literal('move'),
      id: z.string().min(1),
      status: z.nativeEnum(QueueStatus),
      workerId: z.string().optional(),
    })
    .strict(),
]);
const transitions: Record<QueueStatus, QueueStatus[]> = {
  WAITING: ['CALLED', 'SKIPPED', 'CANCELLED'],
  CALLED: ['IN_SERVICE', 'SKIPPED', 'CANCELLED'],
  SKIPPED: ['WAITING', 'CANCELLED'],
  IN_SERVICE: ['COMPLETED'],
  COMPLETED: [],
  EXPIRED: [],
  CANCELLED: [],
};
@Injectable()
export class QueueService {
  constructor(
    private db: PrismaService,
    private events: NotificationsGateway,
  ) {}
  async snapshot(tx: Prisma.TransactionClient, salonId: string, user: RequestUser) {
    const customer = user.role === UserRole.CUSTOMER;
    const role = customer ? 'CUSTOMER' : await branchRole(tx, salonId, user);
    if (role === 'INVENTORY_MANAGER') throw new ForbiddenException();
    const now = new Date();
    const { dateStr: day, dayOfWeek, minutesFromMidnight: t } = utcToIstParts(now);
    const weekday = dayOfWeek as DayOfWeek;
    const salon = await tx.salon.findUnique({
      where: { id: salonId },
      include: {
        workingHours: { where: { dayOfWeek: weekday } },
        holidays: { where: { date: day } },
        services: {
          where: { isActive: true },
          select: {
            id: true,
            name: true,
            durationMinutes: true,
            workers: { select: { workerId: true } },
          },
        },
        workers: {
          where: {
            user: { isActive: true },
            leaves: {
              none: {
                startDate: { lte: day },
                endDate: { gte: day },
                status: 'APPROVED',
              },
            },
          },
          select: {
            id: true,
            user: { select: { name: true } },
            schedules: { where: { dayOfWeek: weekday } },
            bookings: {
              where: {
                bookingDate: day,
                status: { in: ['PENDING', 'ACCEPTED'] },
              },
              select: { startTimeLocal: true, endTimeLocal: true },
            },
          },
        },
        queueEntries: {
          where: {
            day,
            status: { in: ['WAITING', 'CALLED', 'IN_SERVICE', 'SKIPPED'] },
          },
          orderBy: { token: 'asc' },
          include: {
            service: { select: { name: true } },
            customer: { select: { name: true } },
          },
        },
      },
    });
    if (!salon || (customer && (!salon.isActive || salon.verificationStatus !== 'APPROVED')))
      throw new ForbiddenException();
    const hours = salon.workingHours[0],
      holiday = salon.holidays[0];
    const buffer = salon.bufferMinutes;
    const open =
      !!hours &&
      !hours.isClosed &&
      !holiday?.isClosed &&
      salon.isActive &&
      salon.verificationStatus === 'APPROVED' &&
      salon.operationalStatus === 'OPEN';
    const entries = salon.queueEntries;
    const start = open ? min(holiday?.specialOpenTime ?? hours.openingTime) : 1440;
    const end = open ? min(holiday?.specialCloseTime ?? hours.closingTime) : 0;
    const lanes: Lane[] = salon.workers.flatMap((w) => {
      const shift = w.schedules[0];
      if (shift && !shift.isAvailable) return [];
      const blocked: [number, number][] = w.bookings.map((b) => [
        min(b.startTimeLocal) - buffer,
        min(b.endTimeLocal) + buffer,
      ]);
      for (const period of [hours, shift])
        if (period?.breakStart && period.breakEnd)
          blocked.push([min(period.breakStart), min(period.breakEnd)]);
      for (const e of entries)
        if (e.workerId === w.id && e.endsAt)
          blocked.push([0, t + Math.max(1, Math.ceil((+e.endsAt - +now) / 60000)) + buffer]);
      return [
        {
          id: w.id,
          start: Math.max(start, shift ? min(shift.startTime) : 0),
          end: Math.min(end, shift ? min(shift.endTime) : 1440),
          blocked,
        },
      ];
    });
    const eligible = (serviceId: string) => {
      const s = salon.services.find((x) => x.id === serviceId);
      return !s ? [] : s.workers.length ? s.workers.map((w) => w.workerId) : lanes.map((w) => w.id);
    };
    const waiting = entries.filter((e) => e.status === 'WAITING');
    const estimates = plan(
      lanes,
      waiting.map((e) => ({
        id: e.id,
        workers: eligible(e.serviceId),
        duration: e.duration + 1,
      })),
      t,
      buffer,
    );
    const view = {
      canPause: ['OWNER', 'MANAGER', 'RECEPTIONIST'].includes(role),
      paused: salon.queuePaused,
      open: t >= start && t < end,
      services: salon.services.map(({ id, name }) => ({ id, name })),
      entries: entries
        .filter((e) => !customer || e.customerId === user.id)
        .map((e) => {
          const ahead = waiting.findIndex((x) => x.id === e.id);
          const estimate = estimates[ahead];
          return {
            id: e.id,
            token: e.token,
            status: e.status,
            service: e.service.name,
            guest: customer ? undefined : (e.guest ?? e.customer?.name),
            position: ahead < 0 ? null : ahead + 1,
            wait: salon.queuePaused ? null : (estimate?.wait ?? null),
            workers: customer
              ? []
              : salon.workers
                  .filter((w) => estimate?.available.includes(w.id))
                  .map((w) => ({ id: w.id, name: w.user.name })),
          };
        }),
    };
    return { view, entries, day, now, salon, customer };
  }
  async change(salonId: string, user: RequestUser, input: z.infer<typeof action>) {
    try {
      const result = await this.db.$transaction(
        async (tx) => {
          const { view, entries, day, now, salon, customer } = await this.snapshot(
            tx,
            salonId,
            user,
          );
          const actorId = user.id;
          const alerts = [];
          const before = entries
            .filter((e) => e.status === 'WAITING')
            .slice(0, 2)
            .map((e) => e.id);
          if (input.kind === 'pause') {
            if (
              customer ||
              !['OWNER', 'MANAGER', 'RECEPTIONIST'].includes(await branchRole(tx, salonId, user))
            )
              throw new ForbiddenException();
            await tx.salon.update({
              where: { id: salonId },
              data: { queuePaused: input.paused },
            });
          } else if (input.kind === 'join') {
            const service = salon.services.find((s) => s.id === input.serviceId);
            if (!view.open || view.paused || !service)
              throw new ConflictException('Queue closed or service unavailable');
            if (!customer && !input.guest) throw new BadRequestException('Enter a walk-in name');
            const joined = await tx.queueEntry.create({
              data: {
                day,
                salonId,
                customerId: customer ? user.id : null,
                guest: customer ? null : input.guest,
                duration: service.durationMinutes,
                serviceId: service.id,
                history: { create: { actorId, status: 'WAITING' } },
              },
            });
            if (customer)
              entries.push({
                ...joined,
                service: { name: service.name },
                customer: null,
              });
          } else {
            const entry = entries.find((e) => e.id === input.id);
            if (
              !entry ||
              (customer && (entry.customerId !== user.id || input.status !== 'CANCELLED'))
            )
              throw new ForbiddenException();
            const status = input.status;
            if (!transitions[entry.status].includes(status))
              throw new ConflictException('Queue status changed');
            const timed = status === 'CALLED' || status === 'IN_SERVICE';
            if (timed && (!view.open || view.paused))
              throw new ConflictException('Queue is paused or closed');
            if (
              status === 'CALLED' &&
              !view.entries
                .find((e) => e.id === entry.id)
                ?.workers.some((w) => w.id === input.workerId)
            )
              throw new ConflictException('Choose a currently available worker');
            if (status === 'IN_SERVICE') {
              await tx.queueEntry.update({
                where: { id: entry.id },
                data: { status: 'WAITING', workerId: null, endsAt: null },
              });
              const next = await this.snapshot(tx, salonId, user);
              if (
                !next.view.entries
                  .find((e) => e.id === entry.id)
                  ?.workers.some((w) => w.id === entry.workerId)
              )
                throw new ConflictException('Worker unavailable. Skip and recall this token.');
            }
            await tx.queueEntry.update({
              where: { id: entry.id },
              data: {
                status,
                workerId:
                  status === 'CALLED'
                    ? input.workerId
                    : status === 'SKIPPED' || status === 'WAITING'
                      ? null
                      : entry.workerId,
                startedAt: status === 'IN_SERVICE' ? now : entry.startedAt,
                endsAt: timed ? new Date(+now + entry.duration * 60000) : null,
                history: { create: { actorId, status } },
              },
            });
            if (entry.customerId && status === 'CALLED')
              alerts.push(
                await tx.notification.create({
                  data: {
                    userId: entry.customerId,
                    type: 'SYSTEM',
                    salonId,
                    title: 'Your turn',
                    message: 'Token ' + entry.token + ' has been called at ' + salon.name,
                  },
                }),
              );
          }
          const prior = await tx.queueEntry.findMany({
            where: {
              salonId,
              day: { lt: day },
              status: { in: ['WAITING', 'SKIPPED', 'CALLED', 'IN_SERVICE'] },
            },
            select: { id: true },
          });
          if (prior.length) {
            await tx.queueEntry.updateMany({
              where: { id: { in: prior.map((e) => e.id) } },
              data: { status: 'EXPIRED' },
            });
            await tx.queueHistory.createMany({
              data: prior.map((e) => ({
                entryId: e.id,
                actorId,
                status: 'EXPIRED',
              })),
            });
          }
          const front = await tx.queueEntry.findMany({
            where: { day, salonId, status: 'WAITING' },
            orderBy: { token: 'asc' },
            take: 2,
          });
          for (const e of front)
            if (e.customerId && !before.includes(e.id)) {
              alerts.push(
                await tx.notification.create({
                  data: {
                    type: 'SYSTEM',
                    userId: e.customerId,
                    salonId,
                    title: 'Your turn is approaching',
                    message: 'Token ' + e.token + ' is near the front at ' + salon.name,
                  },
                }),
              );
            }
          return { ids: entries.map((e) => e.customerId), alerts };
        },
        { isolationLevel: 'Serializable' },
      );
      this.events.emitToSalon(salonId, 'queue:changed', { salonId });
      for (const id of new Set(result.ids))
        if (id) this.events.emitToUser(id, 'queue:changed', { salonId });
      for (const alert of result.alerts)
        this.events.emitToUser(alert.userId, 'notification:new', alert);
      return { updated: true };
    } catch (error) {
      if (
        error instanceof Prisma.PrismaClientKnownRequestError &&
        ['P2002', 'P2034'].includes(error.code)
      )
        throw new ConflictException(
          'Queue changed or token already active. Refresh before retrying.',
        );
      throw error;
    }
  }
}
@ApiTags('Live queue')
@ApiBearerAuth('access-token')
@Controller('queue')
@Roles(UserRole.SALON_OWNER, UserRole.WORKER, UserRole.CUSTOMER)
class QueueController {
  constructor(
    private queue: QueueService,
    private db: PrismaService,
  ) {}
  @Get('history')
  @Roles(UserRole.CUSTOMER)
  @ApiOperation({ summary: 'My last 50 queue tokens' })
  history(@CurrentUser() user: RequestUser) {
    return this.db.queueEntry.findMany({
      where: { customerId: user.id },
      orderBy: { token: 'desc' },
      take: 50,
      select: {
        id: true,
        day: true,
        token: true,
        salonId: true,
        status: true,
        salon: { select: { name: true } },
        service: { select: { name: true } },
      },
    });
  }
  @Get(':id')
  @ApiOperation({
    summary: 'Live queue, restricted to own tokens for customers',
  })
  async read(@Param('id') id: string, @CurrentUser() user: RequestUser) {
    return (await this.queue.snapshot(this.db, id, user)).view;
  }
  @Post(':id')
  @ApiOperation({
    summary: 'Join, pause, call, start, skip, recall, complete or cancel',
  })
  change(
    @Param('id') id: string,
    @CurrentUser() user: RequestUser,
    @Body(new ZodValidationPipe(action)) input: z.infer<typeof action>,
  ) {
    return this.queue.change(id, user, input);
  }
}
@Module({ controllers: [QueueController], providers: [QueueService] })
export class QueueModule {}
