import {
  Module,
  Controller,
  Get,
  Post,
  Param,
  Query,
  BadRequestException,
  ConflictException,
  ForbiddenException,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import {
  UserRole,
  istLocalToUtcDate,
  utcToIstParts,
  timeStringToMinutes,
} from '@stylehub/shared';
import { Prisma, DayOfWeek } from '@prisma/client';
import {
  CurrentUser,
  RequestUser,
} from '../common/decorators/current-user.decorator';
import { Roles } from '../common/decorators/roles.decorator';
import { PrismaService } from '../prisma/prisma.service';
import { branchRole } from '../salons/operations.controller';

export function workedMinutes(start: Date, end: Date | null) {
  return end
    ? Math.max(0, Math.floor((end.getTime() - start.getTime()) / 60000))
    : 0;
}

@ApiTags('Staff')
@ApiBearerAuth('access-token')
@Controller('branches/:id/staff')
@Roles(UserRole.WORKER, UserRole.SALON_OWNER)
export class StaffController {
  constructor(private db: PrismaService) {}

  @Post('clock/:action')
  @Roles(UserRole.WORKER)
  @ApiOperation({
    summary: 'Clock the authenticated worker in or out using server time',
  })
  async clock(
    @Param('id') salonId: string,
    @CurrentUser() user: RequestUser,
    @Param('action') action: string,
  ) {
    const now = new Date();
    const { dayOfWeek, dateStr, minutesFromMidnight } = utcToIstParts(now);
    const worker = await this.db.workerProfile.findFirst({
      where: { userId: user.id, salonId, user: { isActive: true } },
      select: {
        id: true,
        schedules: { where: { dayOfWeek: dayOfWeek as DayOfWeek } },
        leaves: {
          where: {
            status: 'APPROVED',
            startDate: { lte: dateStr },
            endDate: { gte: dateStr },
          },
        },
      },
    });
    if (!worker) throw new ForbiddenException();
    const workerId = worker.id;
    if (action === 'out') {
      const result = await this.db.staffAttendance.updateMany({
        where: { workerId, checkOut: null, checkIn: { lte: now } },
        data: { checkOut: now },
      });
      if (!result.count) throw new ConflictException('No open shift');
      return result;
    }
    if (action !== 'in') throw new BadRequestException('Choose in or out');
    const shift = worker.schedules[0];
    if (worker.leaves.length || shift?.isAvailable === false)
      throw new ConflictException('Scheduled day off');
    try {
      return await this.db.staffAttendance.create({
        data: {
          workerId,
          day: dateStr,
          checkIn: now,
          lateMinutes: shift
            ? Math.max(
                0,
                minutesFromMidnight - timeStringToMinutes(shift.startTime),
              )
            : 0,
          scheduledEnd: shift
            ? istLocalToUtcDate(dateStr, shift.endTime)
            : null,
        },
      });
    } catch (e) {
      if (
        e instanceof Prisma.PrismaClientKnownRequestError &&
        e.code === 'P2002'
      )
        throw new ConflictException('Already clocked in');
      throw e;
    }
  }

  @Post('leave/:leaveId/:decision')
  @ApiOperation({
    summary: 'Approve or decline a pending request for another team member',
  })
  async decide(
    @Param('id') salonId: string,
    @CurrentUser() user: RequestUser,
    @Param('leaveId') id: string,
    @Param('decision') decision: string,
  ) {
    if (!['approve', 'decline'].includes(decision))
      throw new BadRequestException();
    return this.db.$transaction(
      async (tx) => {
        const role = await branchRole(tx, salonId, user);
        if (role !== 'OWNER' && role !== 'MANAGER')
          throw new ForbiddenException();
        const request = await tx.workerLeave.findFirst({
          where: {
            id,
            status: 'PENDING',
            worker: { salonId, userId: { not: user.id } },
          },
          include: { worker: { select: { userId: true } } },
        });
        if (!request)
          throw new ConflictException('No actionable leave request');
        if (
          decision === 'approve' &&
          (await tx.booking.count({
            where: {
              salonId,
              workerId: request.workerId,
              bookingDate: { gte: request.startDate, lte: request.endDate },
              status: { in: ['ACCEPTED', 'PENDING'] },
            },
          }))
        )
          throw new ConflictException(
            'Resolve affected appointments with customers before approving',
          );
        const status = decision === 'approve' ? 'APPROVED' : 'DECLINED';
        const result = await tx.workerLeave.updateMany({
          where: { id, status: 'PENDING' },
          data: { status },
        });
        if (!result.count) throw new ConflictException();
        await tx.notification.create({
          data: {
            userId: request.worker.userId,
            salonId,
            type: 'SYSTEM',
            title: 'Leave request updated',
            message:
              request.startDate +
              ' to ' +
              request.endDate +
              ' ' +
              status.toLowerCase(),
          },
        });
        return result;
      },
      { isolationLevel: 'Serializable' },
    );
  }

  @Get()
  @ApiOperation({
    summary:
      'Monthly attendance, requests and service performance in India time',
  })
  async report(
    @Param('id') salonId: string,
    @CurrentUser() user: RequestUser,
    @Query('month') month: string,
  ) {
    if (
      typeof month !== 'string' ||
      !/^20[0-9]{2}-(0[1-9]|1[0-2])$/.test(month)
    )
      throw new BadRequestException('Expected YYYY-MM');
    const role = await branchRole(this.db, salonId, user);
    const manages = role === 'OWNER' || role === 'MANAGER';
    const people = await this.db.workerProfile.findMany({
      where: { salonId, ...(!manages ? { userId: user.id } : {}) },
      orderBy: { user: { name: 'asc' } },
      select: {
        id: true,
        userId: true,
        user: { select: { name: true } },
        averageRating: true,
        leaves: {
          where: {
            OR: [
              { status: 'PENDING' },
              {
                startDate: { lte: month + '-31' },
                endDate: { gte: month + '-01' },
              },
            ],
          },
        },
        attendance: {
          where: { OR: [{ day: { startsWith: month } }, { checkOut: null }] },
          orderBy: { checkIn: 'desc' },
        },
        bookings: {
          where: { salonId, bookingDate: { startsWith: month } },
          select: { status: true, priceSnapshot: true, customerId: true },
        },
      },
    });
    return people.map((p) => {
      const shifts = p.attendance.filter((a) => a.day.startsWith(month));
      const done = p.bookings.filter((b) => b.status === 'COMPLETED');
      const visits = new Map<string, number>();
      for (const b of done)
        visits.set(b.customerId, (visits.get(b.customerId) ?? 0) + 1);
      return {
        id: p.id,
        name: p.user.name,
        self: p.userId === user.id,
        canReview: manages && p.userId !== user.id,
        open: p.attendance.some((a) => !a.checkOut),
        shifts,
        leaves: p.leaves,
        minutes: shifts.reduce(
          (n, a) => n + workedMinutes(a.checkIn, a.checkOut),
          0,
        ),
        overtime: shifts.reduce(
          (n, a) =>
            n +
            (a.scheduledEnd
              ? workedMinutes(
                  new Date(Math.max(+a.scheduledEnd, +a.checkIn)),
                  a.checkOut,
                )
              : 0),
          0,
        ),
        days: new Set(shifts.map((a) => a.day)).size,
        completed: done.length,
        total: p.bookings.length,
        repeat: [...visits.values()].filter((n) => n > 1).length,
        rating: p.averageRating,
        value: done.reduce((n, b) => n + b.priceSnapshot, 0),
      };
    });
  }
}
@Module({ controllers: [StaffController] })
export class StaffModule {}
