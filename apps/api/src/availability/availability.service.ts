import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import {
  BookingStatus,
  DayOfWeek as PrismaDayOfWeek,
  SalonOperationalStatus,
  VerificationStatus,
} from '@prisma/client';
import {
  CreateSalonHolidayInput,
  CreateWorkerLeaveInput,
  DayOfWeek,
  DEFAULT_SALON_TIMEZONE,
  getDayOfWeekFromDateStr,
  getTodayIstDateString,
  minutesToTimeString,
  SalonAvailabilityResponseDto,
  timeStringToMinutes,
  TimeSlotDto,
  UpdateWorkerScheduleInput,
  UserRole,
  utcToIstParts,
} from '@stylehub/shared';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class AvailabilityService {
  constructor(private readonly prisma: PrismaService) {}

  /**
   * Computes whether a salon is currently open right now in Asia/Kolkata,
   * factoring in operationalStatus, holidays/special hours, and weekly business hours + breaks.
   */
  computeSalonOpenState(
    salon: {
      operationalStatus: SalonOperationalStatus | string;
      manualClosureReason?: string | null;
      workingHours?: Array<{
        dayOfWeek: DayOfWeek | PrismaDayOfWeek | string;
        openingTime: string;
        closingTime: string;
        breakStart?: string | null;
        breakEnd?: string | null;
        isClosed: boolean;
      }>;
      holidays?: Array<{
        date: string;
        title: string;
        isClosed: boolean;
        specialOpenTime?: string | null;
        specialCloseTime?: string | null;
      }>;
    },
    now: Date = new Date(),
  ): { isCurrentlyOpen: boolean; statusLabel: string; closureReason: string | null } {
    if (salon.operationalStatus === SalonOperationalStatus.TEMPORARILY_CLOSED) {
      return {
        isCurrentlyOpen: false,
        statusLabel: 'Temporarily Closed',
        closureReason: salon.manualClosureReason || 'Temporarily closed by salon',
      };
    }

    if (salon.operationalStatus === SalonOperationalStatus.CLOSED) {
      return {
        isCurrentlyOpen: false,
        statusLabel: 'Closed',
        closureReason: salon.manualClosureReason || 'Salon is currently closed',
      };
    }

    const ist = utcToIstParts(now);
    const holiday = salon.holidays?.find((h) => h.date === ist.dateStr);
    if (holiday) {
      if (holiday.isClosed) {
        return {
          isCurrentlyOpen: false,
          statusLabel: `Closed (${holiday.title})`,
          closureReason: `Holiday: ${holiday.title}`,
        };
      }
      if (holiday.specialOpenTime && holiday.specialCloseTime) {
        const openM = timeStringToMinutes(holiday.specialOpenTime);
        const closeM = timeStringToMinutes(holiday.specialCloseTime);
        const isOpen = ist.minutesFromMidnight >= openM && ist.minutesFromMidnight < closeM;
        return {
          isCurrentlyOpen: isOpen,
          statusLabel: isOpen
            ? `Open Today · ${holiday.specialOpenTime}–${holiday.specialCloseTime}`
            : `Closed · Special hours ${holiday.specialOpenTime}–${holiday.specialCloseTime}`,
          closureReason: isOpen ? null : `${holiday.title} special hours`,
        };
      }
    }

    const todayHours = salon.workingHours?.find(
      (wh) => String(wh.dayOfWeek) === String(ist.dayOfWeek),
    );
    if (!todayHours || todayHours.isClosed) {
      return {
        isCurrentlyOpen: false,
        statusLabel: 'Closed Today',
        closureReason: 'Closed according to weekly schedule',
      };
    }

    const openMin = timeStringToMinutes(todayHours.openingTime);
    const closeMin = timeStringToMinutes(todayHours.closingTime);

    if (ist.minutesFromMidnight < openMin || ist.minutesFromMidnight >= closeMin) {
      return {
        isCurrentlyOpen: false,
        statusLabel: `Closed · Opens ${todayHours.openingTime}`,
        closureReason: `Business hours: ${todayHours.openingTime} – ${todayHours.closingTime}`,
      };
    }

    if (todayHours.breakStart && todayHours.breakEnd) {
      const bStart = timeStringToMinutes(todayHours.breakStart);
      const bEnd = timeStringToMinutes(todayHours.breakEnd);
      if (ist.minutesFromMidnight >= bStart && ist.minutesFromMidnight < bEnd) {
        return {
          isCurrentlyOpen: false,
          statusLabel: `On Break until ${todayHours.breakEnd}`,
          closureReason: `Lunch break (${todayHours.breakStart} – ${todayHours.breakEnd})`,
        };
      }
    }

    return {
      isCurrentlyOpen: true,
      statusLabel: `Open Now · Closes ${todayHours.closingTime}`,
      closureReason: null,
    };
  }

  /**
   * Computes bookable time slots in Asia/Kolkata for a given salon, date, service, and optional worker.
   */
  async getAvailableSlots(params: {
    salonId: string;
    date: string;
    serviceId: string;
    workerId?: string;
    excludeBookingId?: string;
    durationOverride?: number;
    now?: Date;
  }): Promise<SalonAvailabilityResponseDto> {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(params.date)) {
      throw new BadRequestException('date must be in YYYY-MM-DD format');
    }

    const now = params.now ?? new Date();
    const todayIst = getTodayIstDateString(now);

    if (params.date < todayIst) {
      return {
        salonId: params.salonId,
        date: params.date,
        timezone: DEFAULT_SALON_TIMEZONE,
        serviceId: params.serviceId,
        durationMinutes: 0,
        isOpenForDate: false,
        closureReason: 'Cannot book appointments in the past',
        slots: [],
      };
    }

    const salon = await this.prisma.salon.findUnique({
      where: { id: params.salonId },
      include: {
        workingHours: true,
        holidays: { where: { date: params.date } },
      },
    });

    if (!salon || !salon.isActive) {
      throw new NotFoundException('Salon not found');
    }

    if (salon.verificationStatus !== VerificationStatus.APPROVED) {
      throw new ForbiddenException('Salon is not approved for bookings');
    }

    const service = await this.prisma.service.findUnique({
      where: { id: params.serviceId },
    });

    if (!service || service.salonId !== salon.id || !service.isActive) {
      throw new NotFoundException('Service not found or inactive for this salon');
    }

    if (salon.operationalStatus !== SalonOperationalStatus.OPEN) {
      return {
        salonId: salon.id,
        date: params.date,
        timezone: DEFAULT_SALON_TIMEZONE,
        serviceId: service.id,
        durationMinutes: service.durationMinutes,
        isOpenForDate: false,
        closureReason:
          salon.manualClosureReason ||
          (salon.operationalStatus === SalonOperationalStatus.TEMPORARILY_CLOSED
            ? 'Salon is temporarily closed'
            : 'Salon is closed'),
        slots: [],
      };
    }

    const holiday = salon.holidays[0];
    const dayOfWeek = getDayOfWeekFromDateStr(params.date);
    const workingHour = salon.workingHours.find((wh) => String(wh.dayOfWeek) === String(dayOfWeek));

    let salonOpenStr: string;
    let salonCloseStr: string;
    let salonBreakStartStr: string | null = null;
    let salonBreakEndStr: string | null = null;

    if (holiday) {
      if (holiday.isClosed) {
        return {
          salonId: salon.id,
          date: params.date,
          timezone: DEFAULT_SALON_TIMEZONE,
          serviceId: service.id,
          durationMinutes: service.durationMinutes,
          isOpenForDate: false,
          closureReason: `Holiday: ${holiday.title}`,
          slots: [],
        };
      }
      if (!holiday.specialOpenTime || !holiday.specialCloseTime) {
        return {
          salonId: salon.id,
          date: params.date,
          timezone: DEFAULT_SALON_TIMEZONE,
          serviceId: service.id,
          durationMinutes: service.durationMinutes,
          isOpenForDate: false,
          closureReason: `${holiday.title} hours unavailable`,
          slots: [],
        };
      }
      salonOpenStr = holiday.specialOpenTime;
      salonCloseStr = holiday.specialCloseTime;
    } else {
      if (!workingHour || workingHour.isClosed) {
        return {
          salonId: salon.id,
          date: params.date,
          timezone: DEFAULT_SALON_TIMEZONE,
          serviceId: service.id,
          durationMinutes: service.durationMinutes,
          isOpenForDate: false,
          closureReason: 'Salon is closed on this day',
          slots: [],
        };
      }
      salonOpenStr = workingHour.openingTime;
      salonCloseStr = workingHour.closingTime;
      salonBreakStartStr = workingHour.breakStart ?? null;
      salonBreakEndStr = workingHour.breakEnd ?? null;
    }

    const salonOpenMin = timeStringToMinutes(salonOpenStr);
    const salonCloseMin = timeStringToMinutes(salonCloseStr);
    const salonBreakStartMin = salonBreakStartStr ? timeStringToMinutes(salonBreakStartStr) : null;
    const salonBreakEndMin = salonBreakEndStr ? timeStringToMinutes(salonBreakEndStr) : null;

    // Fetch active workers explicitly assigned to this service (or filtered to specific workerId).
    // If no workers are explicitly linked to this service yet, fall back to all active workers in the salon
    // (matching the booking UI's behavior when a newly created service has no WorkerService rows).
    let workerLinks = await this.prisma.workerService.findMany({
      where: {
        serviceId: service.id,
        ...(params.workerId ? { workerId: params.workerId } : {}),
        worker: {
          salonId: salon.id,
          user: { isActive: true },
        },
      },
      include: {
        worker: {
          include: {
            user: {
              select: { id: true, name: true, profileImage: true, isActive: true },
            },
            schedules: {
              where: { dayOfWeek: dayOfWeek as PrismaDayOfWeek },
            },
            leaves: {
              where: {
                status: 'APPROVED',
                startDate: { lte: params.date },
                endDate: { gte: params.date },
              },
            },
          },
        },
      },
    });

    if (workerLinks.length === 0) {
      const hasAnyExplicitAssignment = params.workerId
        ? (
            await this.prisma.workerService.findMany({
              where: {
                serviceId: service.id,
                worker: {
                  salonId: salon.id,
                  user: { isActive: true },
                },
              },
              select: { workerId: true },
            })
          ).length > 0
        : false;

      if (!hasAnyExplicitAssignment) {
        const salonWorkers = await this.prisma.workerProfile.findMany({
          where: {
            salonId: salon.id,
            user: { isActive: true },
          },
          include: {
            user: {
              select: { id: true, name: true, profileImage: true, isActive: true },
            },
            schedules: {
              where: { dayOfWeek: dayOfWeek as PrismaDayOfWeek },
            },
            leaves: {
              where: {
                status: 'APPROVED',
                startDate: { lte: params.date },
                endDate: { gte: params.date },
              },
            },
          },
        });

        const candidateWorkers = params.workerId
          ? salonWorkers.filter((w) => w.id === params.workerId)
          : salonWorkers;

        workerLinks = candidateWorkers.map((worker) => ({
          id: `fallback_${worker.id}_${service.id}`,
          workerId: worker.id,
          serviceId: service.id,
          worker,
        })) as typeof workerLinks;
      }
    }

    if (workerLinks.length === 0) {
      return {
        salonId: salon.id,
        date: params.date,
        timezone: DEFAULT_SALON_TIMEZONE,
        serviceId: service.id,
        durationMinutes: service.durationMinutes,
        isOpenForDate: true,
        closureReason: params.workerId
          ? 'Selected stylist is not assigned to this service or unavailable'
          : 'No active stylists are currently assigned to this service',
        slots: [],
      };
    }

    const workerIds = workerLinks.map((wl) => wl.workerId);
    const existingBookings = await this.prisma.booking.findMany({
      where: {
        workerId: { in: workerIds },
        bookingDate: params.date,
        status: { in: [BookingStatus.PENDING, BookingStatus.ACCEPTED] },
        ...(params.excludeBookingId ? { id: { not: params.excludeBookingId } } : {}),
      },
      select: {
        id: true,
        workerId: true,
        startTimeLocal: true,
        endTimeLocal: true,
      },
    });

    const inService = await this.prisma.queueEntry.findMany({
      where: {
        day: params.date,
        workerId: { in: workerIds },
        status: { in: ['CALLED', 'IN_SERVICE'] },
      },
      select: { workerId: true, endsAt: true },
    });
    const interval = Math.max(salon.slotIntervalMinutes || 15, 5);
    const buffer = Math.max(salon.bufferMinutes || 0, 0);
    const duration = params.durationOverride ?? service.durationMinutes;
    const istNow = utcToIstParts(now);
    const minBookableMinForToday = params.date === todayIst ? istNow.minutesFromMidnight + 15 : -1;

    const slotMap = new Map<
      string,
      {
        startTime: string;
        endTime: string;
        availableWorkers: TimeSlotDto['availableWorkers'];
      }
    >();

    for (const link of workerLinks) {
      const worker = link.worker;
      if (!worker.user?.isActive) continue;
      if (worker.leaves.length > 0) continue;

      const schedule = worker.schedules[0];
      // If a worker has schedules configured and marked unavailable on this day, skip
      if (schedule && !schedule.isAvailable) continue;

      const wStartMin = schedule
        ? Math.max(salonOpenMin, timeStringToMinutes(schedule.startTime))
        : salonOpenMin;
      const wEndMin = schedule
        ? Math.min(salonCloseMin, timeStringToMinutes(schedule.endTime))
        : salonCloseMin;

      if (wEndMin - wStartMin < duration) continue;

      const wBreakStartMin = schedule?.breakStart ? timeStringToMinutes(schedule.breakStart) : null;
      const wBreakEndMin = schedule?.breakEnd ? timeStringToMinutes(schedule.breakEnd) : null;

      const workerBookings = existingBookings
        .filter((b) => b.workerId === worker.id)
        .map((b) => ({
          start: timeStringToMinutes(b.startTimeLocal) - buffer,
          end: timeStringToMinutes(b.endTimeLocal) + buffer,
        }));

      for (const item of inService)
        if (item.workerId === worker.id && item.endsAt)
          workerBookings.push({
            start: 0,
            end: utcToIstParts(item.endsAt).minutesFromMidnight + 1 + buffer,
          });
      for (let t = wStartMin; t + duration <= wEndMin; t += interval) {
        if (t < minBookableMinForToday) continue;

        const slotEnd = t + duration;

        // Check salon break overlap
        if (
          salonBreakStartMin !== null &&
          salonBreakEndMin !== null &&
          t < salonBreakEndMin &&
          slotEnd > salonBreakStartMin
        ) {
          continue;
        }

        // Check worker break overlap
        if (
          wBreakStartMin !== null &&
          wBreakEndMin !== null &&
          t < wBreakEndMin &&
          slotEnd > wBreakStartMin
        ) {
          continue;
        }

        // Check existing booking + buffer overlap
        const hasConflict = workerBookings.some((b) => t < b.end && slotEnd > b.start);
        if (hasConflict) continue;

        const startStr = minutesToTimeString(t);
        const endStr = minutesToTimeString(slotEnd);

        const existingSlot = slotMap.get(startStr) ?? {
          startTime: startStr,
          endTime: endStr,
          availableWorkers: [],
        };

        existingSlot.availableWorkers.push({
          id: worker.id,
          name: worker.user.name,
          specialization: worker.specialization,
          profileImage: worker.user.profileImage,
          averageRating: worker.averageRating,
        });

        slotMap.set(startStr, existingSlot);
      }
    }

    const slots = Array.from(slotMap.values()).sort((a, b) =>
      a.startTime.localeCompare(b.startTime),
    );

    return {
      salonId: salon.id,
      date: params.date,
      timezone: DEFAULT_SALON_TIMEZONE,
      serviceId: service.id,
      durationMinutes: duration,
      isOpenForDate: true,
      closureReason: null,
      slots,
    };
  }

  // --- Salon Holidays & Blocked Dates ---
  async getSalonHolidays(salonId: string) {
    const salon = await this.prisma.salon.findUnique({
      where: { id: salonId },
      select: { id: true },
    });
    if (!salon) throw new NotFoundException('Salon not found');

    return this.prisma.salonHoliday.findMany({
      where: { salonId },
      orderBy: { date: 'asc' },
    });
  }

  async upsertSalonHoliday(salonId: string, ownerId: string, input: CreateSalonHolidayInput) {
    const salon = await this.prisma.salon.findUnique({
      where: { id: salonId },
      select: { id: true, ownerId: true },
    });
    if (!salon) throw new NotFoundException('Salon not found');
    if (salon.ownerId !== ownerId) {
      throw new ForbiddenException('You can only configure holidays for your own salon');
    }

    return this.prisma.salonHoliday.upsert({
      where: {
        salonId_date: { salonId, date: input.date },
      },
      create: {
        salonId,
        date: input.date,
        title: input.title,
        isClosed: input.isClosed,
        specialOpenTime: input.isClosed ? null : input.specialOpenTime || null,
        specialCloseTime: input.isClosed ? null : input.specialCloseTime || null,
      },
      update: {
        title: input.title,
        isClosed: input.isClosed,
        specialOpenTime: input.isClosed ? null : input.specialOpenTime || null,
        specialCloseTime: input.isClosed ? null : input.specialCloseTime || null,
      },
    });
  }

  async deleteSalonHoliday(salonId: string, holidayId: string, ownerId: string) {
    const holiday = await this.prisma.salonHoliday.findUnique({
      where: { id: holidayId },
      include: { salon: { select: { ownerId: true } } },
    });
    if (!holiday || holiday.salonId !== salonId) {
      throw new NotFoundException('Holiday entry not found');
    }
    if (holiday.salon.ownerId !== ownerId) {
      throw new ForbiddenException('Unauthorized');
    }

    await this.prisma.salonHoliday.delete({ where: { id: holidayId } });
    return { deleted: true };
  }

  // --- Worker Schedule & Leaves ---
  private async verifyWorkerAccess(workerId: string, requester: { id: string; role: UserRole }) {
    const worker = await this.prisma.workerProfile.findUnique({
      where: { id: workerId },
      include: { salon: { select: { ownerId: true } } },
    });
    if (!worker) throw new NotFoundException('Worker not found');

    const isOwner =
      requester.role === UserRole.SALON_OWNER && worker.salon.ownerId === requester.id;
    const isSelf = requester.role === UserRole.WORKER && worker.userId === requester.id;

    if (!isOwner && !isSelf) {
      throw new ForbiddenException('Not authorized to manage this worker schedule');
    }
    return worker;
  }

  async updateWorkerSchedule(
    workerId: string,
    requester: { id: string; role: UserRole },
    input: UpdateWorkerScheduleInput,
  ) {
    await this.verifyWorkerAccess(workerId, requester);

    await this.prisma.$transaction(async (tx) => {
      for (const item of input.schedules) {
        await tx.workerSchedule.upsert({
          where: {
            workerId_dayOfWeek: {
              workerId,
              dayOfWeek: item.dayOfWeek as PrismaDayOfWeek,
            },
          },
          create: {
            workerId,
            dayOfWeek: item.dayOfWeek as PrismaDayOfWeek,
            startTime: item.startTime,
            endTime: item.endTime,
            breakStart: item.breakStart || null,
            breakEnd: item.breakEnd || null,
            isAvailable: item.isAvailable,
          },
          update: {
            startTime: item.startTime,
            endTime: item.endTime,
            breakStart: item.breakStart || null,
            breakEnd: item.breakEnd || null,
            isAvailable: item.isAvailable,
          },
        });
      }
    });

    return this.prisma.workerSchedule.findMany({
      where: { workerId },
    });
  }

  async createWorkerLeave(
    workerId: string,
    requester: { id: string; role: UserRole },
    input: CreateWorkerLeaveInput,
  ) {
    const worker = await this.verifyWorkerAccess(workerId, requester);
    const pending = requester.role === UserRole.WORKER;
    return this.prisma.$transaction(
      async (tx) => {
        if (
          await tx.workerLeave.count({
            where: {
              workerId,
              status: { in: ['PENDING', 'APPROVED'] },
              startDate: { lte: input.endDate },
              endDate: { gte: input.startDate },
            },
          })
        )
          throw new BadRequestException('Overlapping leave');
        if (
          !pending &&
          (await tx.booking.count({
            where: {
              workerId,
              status: { in: ['ACCEPTED', 'PENDING'] },
              bookingDate: { gte: input.startDate, lte: input.endDate },
            },
          }))
        )
          throw new BadRequestException('Resolve affected appointments before scheduling leave');
        const leave = await tx.workerLeave.create({
          data: {
            workerId,
            startDate: input.startDate,
            endDate: input.endDate,
            reason: input.reason ?? null,
            status: pending ? 'PENDING' : 'APPROVED',
          },
        });
        if (pending)
          await tx.notification.create({
            data: {
              userId: worker.salon.ownerId,
              salonId: worker.salonId,
              type: 'SYSTEM',
              title: 'Leave request',
              message: 'Review time off from ' + input.startDate + ' to ' + input.endDate,
            },
          });
        return leave;
      },
      { isolationLevel: 'Serializable' },
    );
  }

  async deleteWorkerLeave(
    workerId: string,
    leaveId: string,
    requester: { id: string; role: UserRole },
  ) {
    await this.verifyWorkerAccess(workerId, requester);

    const leave = await this.prisma.workerLeave.findUnique({
      where: { id: leaveId },
    });
    if (!leave || leave.workerId !== workerId) {
      throw new NotFoundException('Leave record not found');
    }

    if (requester.role === UserRole.WORKER && leave.status !== 'PENDING')
      throw new ForbiddenException('Only pending requests can be withdrawn');
    const result = await this.prisma.workerLeave.updateMany({
      where: { id: leaveId, status: leave.status },
      data: { status: 'WITHDRAWN' },
    });
    if (!result.count) throw new BadRequestException('Leave changed. Reload and retry.');
    return { deleted: true };
  }
}
