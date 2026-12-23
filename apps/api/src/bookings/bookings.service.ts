import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { BookingStatus, Prisma } from '@prisma/client';
import {
  CancelBookingInput,
  CreateBookingInput,
  DEFAULT_SALON_TIMEZONE,
  getTodayIstDateString,
  istLocalToUtcDate,
  minutesToTimeString,
  NotificationType,
  OwnerBookingOverviewDto,
  RejectBookingInput,
  RescheduleBookingInput,
  timeStringToMinutes,
  UserRole,
  utcToIstParts,
} from '@stylehub/shared';
import { earn } from '../loyalty/loyalty.module';
import { AvailabilityService } from '../availability/availability.service';
import { NotificationsService } from '../notifications/notifications.service';
import { PrismaService } from '../prisma/prisma.service';

const BOOKING_INCLUDE = {
  customer: {
    select: {
      id: true,
      name: true,
      email: true,
      phone: true,
      profileImage: true,
    },
  },
  salon: {
    select: {
      id: true,
      ownerId: true,
      name: true,
      address: true,
      city: true,
      state: true,
      phone: true,
      email: true,
      coverImage: true,
      bufferMinutes: true,
      cancellationWindowMinutes: true,
      cancellationPolicy: true,
    },
  },
  worker: {
    include: {
      user: {
        select: {
          id: true,
          name: true,
          email: true,
          phone: true,
          profileImage: true,
        },
      },
    },
  },
  service: true,
  hairstyle: true,
  review: true,
};

@Injectable()
export class BookingsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly availabilityService: AvailabilityService,
    private readonly notificationsService: NotificationsService,
  ) {}

  private generateBookingCode(): string {
    const rand = Math.random().toString(36).substring(2, 7).toUpperCase();
    const stamp = Date.now().toString().slice(-4);
    return `SH-${stamp}${rand}`;
  }

  async createBooking(customerId: string, input: CreateBookingInput) {
    const availability = await this.availabilityService.getAvailableSlots({
      salonId: input.salonId,
      date: input.bookingDate,
      serviceId: input.serviceId,
      workerId: input.workerId || undefined,
    });

    if (!availability.isOpenForDate) {
      throw new BadRequestException(
        availability.closureReason || 'Salon is closed on the selected date',
      );
    }

    const matchingSlot = availability.slots.find((s) => s.startTime === input.startTime);

    if (!matchingSlot || matchingSlot.availableWorkers.length === 0) {
      throw new ConflictException(
        'Selected time slot is unavailable or already booked. Please choose another slot.',
      );
    }

    const chosenWorker = input.workerId
      ? matchingSlot.availableWorkers.find((w) => w.id === input.workerId)
      : matchingSlot.availableWorkers[0];

    if (!chosenWorker) {
      throw new ConflictException('Selected stylist is unavailable at this time');
    }

    const service = await this.prisma.service.findUnique({
      where: { id: input.serviceId },
      include: { salon: true },
    });

    if (!service || service.salonId !== input.salonId || !service.isActive) {
      throw new NotFoundException('Service not found');
    }

    let resolvedHairstyleId: string | null = null;
    let resolvedStyleName: string | null = input.styleNameSnapshot?.trim() || null;
    if (input.hairstyleId) {
      const styleRow = await this.prisma.hairstyle.findFirst({
        where: {
          OR: [{ id: input.hairstyleId }, { slug: input.hairstyleId }],
        },
        select: { id: true, name: true },
      });
      if (styleRow) {
        resolvedHairstyleId = styleRow.id;
        resolvedStyleName = styleRow.name;
      }
    }

    const startMin = timeStringToMinutes(input.startTime);
    const endMin = startMin + service.durationMinutes;
    const endTimeLocal = minutesToTimeString(endMin);
    const startTimeUtc = istLocalToUtcDate(input.bookingDate, input.startTime);
    const endTimeUtc = istLocalToUtcDate(input.bookingDate, endTimeLocal);

    const bufferMs = Math.max(service.salon.bufferMinutes || 0, 0) * 60_000;
    const bufferedStart = new Date(startTimeUtc.getTime() - bufferMs);
    const bufferedEnd = new Date(endTimeUtc.getTime() + bufferMs);

    let booking;
    try {
      booking = await this.prisma.$transaction(
        async (tx) => {
          const conflict = await tx.booking.findFirst({
            where: {
              workerId: chosenWorker.id,
              status: { in: [BookingStatus.PENDING, BookingStatus.ACCEPTED] },
              startTimeUtc: { lt: bufferedEnd },
              endTimeUtc: { gt: bufferedStart },
            },
            select: { id: true },
          });

          if (
            conflict ||
            (await tx.queueEntry.findFirst({
              where: {
                workerId: chosenWorker.id,
                status: { in: ['CALLED', 'IN_SERVICE'] },
                endsAt: { gt: bufferedStart },
              },
            }))
          ) {
            throw new ConflictException(
              'This time slot was just reserved by another guest. Please select another time.',
            );
          }

          return tx.booking.create({
            data: {
              bookingCode: this.generateBookingCode(),
              customerId,
              salonId: service.salonId,
              workerId: chosenWorker.id,
              serviceId: service.id,
              // Authoritative server-side snapshots
              serviceNameSnapshot: service.name,
              priceSnapshot: service.price,
              durationSnapshot: service.durationMinutes,
              hairstyleId: resolvedHairstyleId,
              styleNameSnapshot: resolvedStyleName,
              bookingDate: input.bookingDate,
              startTimeLocal: input.startTime,
              endTimeLocal,
              startTimeUtc,
              endTimeUtc,
              timezone: DEFAULT_SALON_TIMEZONE,
              status: BookingStatus.PENDING,
              notes: input.notes ?? null,
            },
            include: BOOKING_INCLUDE,
          });
        },
        { isolationLevel: Prisma.TransactionIsolationLevel.Serializable },
      );
    } catch (err) {
      if (err instanceof Prisma.PrismaClientKnownRequestError && err.code === 'P2034') {
        throw new ConflictException(
          'Concurrent booking detected for this slot. Please pick another available time.',
        );
      }
      throw err;
    }

    // Real-time notifications (customer, owner, assigned worker)
    await Promise.all([
      this.notificationsService.notifyUser({
        userId: customerId,
        type: NotificationType.BOOKING_RECEIVED,
        title: 'Booking Request Received',
        message: `Your request for ${booking.serviceNameSnapshot} at ${booking.salon.name} on ${booking.bookingDate} at ${booking.startTimeLocal} IST is pending confirmation.`,
        bookingId: booking.id,
        salonId: booking.salonId,
        bookingPayload: booking,
      }),
      this.notificationsService.notifyUser({
        userId: booking.salon.ownerId,
        type: NotificationType.BOOKING_RECEIVED,
        title: 'New Appointment Request',
        message: `${booking.customer.name} requested ${booking.serviceNameSnapshot} on ${booking.bookingDate} at ${booking.startTimeLocal} IST.`,
        bookingId: booking.id,
        salonId: booking.salonId,
        bookingPayload: booking,
      }),
      ...(booking.worker.userId !== booking.salon.ownerId
        ? [
            this.notificationsService.notifyUser({
              userId: booking.worker.userId,
              type: NotificationType.BOOKING_RECEIVED,
              title: 'New Client Assignment Request',
              message: `${booking.customer.name} booked ${booking.serviceNameSnapshot} with you on ${booking.bookingDate} at ${booking.startTimeLocal} IST.`,
              bookingId: booking.id,
              salonId: booking.salonId,
              bookingPayload: booking,
            }),
          ]
        : []),
    ]);

    this.notificationsService.emitBookingEventToSalon(booking.salonId, booking);

    return booking;
  }

  async getMyBookings(
    requester: { id: string; role: UserRole },
    params: { status?: BookingStatus; page?: number; limit?: number },
  ) {
    const page = Math.max(params.page ?? 1, 1);
    const limit = Math.min(Math.max(params.limit ?? 20, 1), 50);
    const skip = (page - 1) * limit;

    let where: Record<string, unknown> = {};
    if (requester.role === UserRole.CUSTOMER) {
      where = { customerId: requester.id };
    } else if (requester.role === UserRole.WORKER) {
      const worker = await this.prisma.workerProfile.findUnique({
        where: { userId: requester.id },
        select: { id: true },
      });
      if (!worker) throw new NotFoundException('Worker profile not found');
      where = { workerId: worker.id };
    } else if (requester.role === UserRole.SALON_OWNER) {
      where = { salon: { ownerId: requester.id } };
    }

    if (params.status) {
      where = { ...where, status: params.status };
    }

    const [items, total] = await this.prisma.$transaction([
      this.prisma.booking.findMany({
        where,
        include: BOOKING_INCLUDE,
        orderBy: [{ bookingDate: 'desc' }, { startTimeLocal: 'desc' }],
        skip,
        take: limit,
      }),
      this.prisma.booking.count({ where }),
    ]);

    return {
      data: items,
      meta: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
      },
    };
  }

  async getSalonBookings(
    salonId: string,
    requester: { id: string; role: UserRole },
    params: { status?: BookingStatus; date?: string; page?: number; limit?: number },
  ) {
    await this.assertSalonManagerAccess(salonId, requester);

    const page = Math.max(params.page ?? 1, 1);
    const limit = Math.min(Math.max(params.limit ?? 30, 1), 100);
    const skip = (page - 1) * limit;

    let workerFilter: Record<string, unknown> = {};
    if (requester.role === UserRole.WORKER) {
      const worker = await this.prisma.workerProfile.findUnique({
        where: { userId: requester.id },
        select: { id: true },
      });
      workerFilter = { workerId: worker?.id };
    }

    const where = {
      salonId,
      ...workerFilter,
      ...(params.status ? { status: params.status } : {}),
      ...(params.date ? { bookingDate: params.date } : {}),
    };

    const [items, total] = await this.prisma.$transaction([
      this.prisma.booking.findMany({
        where,
        include: BOOKING_INCLUDE,
        orderBy: [{ bookingDate: 'asc' }, { startTimeLocal: 'asc' }],
        skip,
        take: limit,
      }),
      this.prisma.booking.count({ where }),
    ]);

    return {
      data: items,
      meta: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
      },
    };
  }

  async getSalonBookingOverview(
    salonId: string,
    requester: { id: string; role: UserRole },
  ): Promise<OwnerBookingOverviewDto> {
    await this.assertSalonManagerAccess(salonId, requester);

    const todayIst = getTodayIstDateString();
    const sevenDaysAgoUtc = new Date(Date.now() - 6 * 24 * 60 * 60 * 1000);
    const startWindowIst = utcToIstParts(sevenDaysAgoUtc).dateStr;

    const allBookings = await this.prisma.booking.findMany({
      where: { salonId },
      select: {
        id: true,
        bookingDate: true,
        status: true,
        priceSnapshot: true,
      },
    });

    let todayCount = 0;
    let pendingCount = 0;
    let acceptedCount = 0;
    let completedCount = 0;
    let cancelledCount = 0;
    let dailyEarnings = 0;

    for (const b of allBookings) {
      if (
        b.bookingDate === todayIst &&
        b.status !== BookingStatus.CANCELLED &&
        b.status !== BookingStatus.REJECTED
      ) {
        todayCount++;
      }
      if (b.status === BookingStatus.PENDING) pendingCount++;
      if (b.status === BookingStatus.ACCEPTED) acceptedCount++;
      if (b.status === BookingStatus.COMPLETED) {
        completedCount++;
        if (b.bookingDate === todayIst) dailyEarnings += b.priceSnapshot;
      }
      if (b.status === BookingStatus.CANCELLED) cancelledCount++;
    }

    const weeklyOverview: OwnerBookingOverviewDto['weeklyOverview'] = [];
    for (let i = 6; i >= 0; i--) {
      const d = new Date(Date.now() - i * 24 * 60 * 60 * 1000);
      const parts = utcToIstParts(d);
      const dayBookings = allBookings.filter(
        (b) => b.bookingDate === parts.dateStr && b.bookingDate >= startWindowIst,
      );
      const completedDay = dayBookings.filter((b) => b.status === BookingStatus.COMPLETED);
      weeklyOverview.push({
        date: parts.dateStr,
        label: parts.dayOfWeek.slice(0, 3),
        total: dayBookings.length,
        completed: completedDay.length,
        revenue: completedDay.reduce((sum, item) => sum + item.priceSnapshot, 0),
      });
    }

    return {
      todayCount,
      pendingCount,
      acceptedCount,
      completedCount,
      cancelledCount,
      dailyEarnings,
      weeklyOverview,
    };
  }

  async getBookingById(bookingId: string, requester: { id: string; role: UserRole }) {
    const booking = await this.prisma.booking.findUnique({
      where: { id: bookingId },
      include: BOOKING_INCLUDE,
    });
    if (!booking) throw new NotFoundException('Booking not found');

    const isCustomer = booking.customerId === requester.id;
    const isOwner = booking.salon.ownerId === requester.id;
    const isWorker = booking.worker.userId === requester.id;
    const isAdmin = requester.role === UserRole.ADMIN;

    if (!isCustomer && !isOwner && !isWorker && !isAdmin) {
      throw new ForbiddenException('You are not authorized to view this booking');
    }

    return booking;
  }

  async acceptBooking(bookingId: string, requester: { id: string; role: UserRole }) {
    const booking = await this.loadAndAuthorizeManager(bookingId, requester);
    if (booking.status !== BookingStatus.PENDING) {
      throw new BadRequestException(
        `Only PENDING bookings can be accepted (current: ${booking.status})`,
      );
    }

    const updated = await this.prisma.booking.update({
      where: { id: bookingId, status: BookingStatus.PENDING, updatedAt:booking.updatedAt },
      data: { status: BookingStatus.ACCEPTED },
      include: BOOKING_INCLUDE,
    });

    await this.notificationsService.notifyUser({
      userId: updated.customerId,
      type: NotificationType.BOOKING_ACCEPTED,
      title: 'Appointment Accepted',
      message: `${updated.salon.name} accepted your ${updated.serviceNameSnapshot} appointment for ${updated.bookingDate} at ${updated.startTimeLocal} IST.`,
      bookingId: updated.id,
      salonId: updated.salonId,
      bookingPayload: updated,
    });
    this.notificationsService.emitBookingEventToSalon(updated.salonId, updated);

    return updated;
  }

  async rejectBooking(
    bookingId: string,
    requester: { id: string; role: UserRole },
    input: RejectBookingInput,
  ) {
    const booking = await this.loadAndAuthorizeManager(bookingId, requester);
    if (booking.status !== BookingStatus.PENDING && booking.status !== BookingStatus.ACCEPTED) {
      throw new BadRequestException(`Cannot reject a booking in ${booking.status} status`);
    }

    const updated = await this.prisma.$transaction(
      async (tx) => {
        const result = await tx.booking.update({
          where: { id: bookingId, status: booking.status, updatedAt: booking.updatedAt },
          data: {
            status: BookingStatus.REJECTED,
            rejectionReason: input.reason,
          },
          include: BOOKING_INCLUDE,
        });
        const usage = await tx.membershipUsage.findUnique({ where: { bookingId } });
        if (usage && !usage.reversedAt) {
          await tx.membershipUsage.update({
            where: { bookingId, reversedAt: null },
            data: { reversedAt: new Date() },
          });
          if (usage.credit)
            await tx.customerMembership.update({
              where: { id: usage.membershipId },
              data: { remaining: { increment: 1 } },
            });
        }
        const used = await tx.loyaltyTransaction.findUnique({
          where: { bookingId_kind: { bookingId, kind: 'REDEEM' } },
        });
        if (used)
          await tx.loyaltyTransaction.create({
            data: { bookingId, accountId: used.accountId, kind: 'REFUND', points: -used.points },
          });
        return result;
      },
      { isolationLevel: 'Serializable' },
    );

    await this.notificationsService.notifyUser({
      userId: updated.customerId,
      type: NotificationType.BOOKING_REJECTED,
      title: 'Appointment Declined',
      message: `${updated.salon.name} declined your booking for ${updated.bookingDate} at ${updated.startTimeLocal} IST. Reason: ${input.reason}`,
      bookingId: updated.id,
      salonId: updated.salonId,
      bookingPayload: updated,
    });
    this.notificationsService.emitBookingEventToSalon(updated.salonId, updated);

    await this.alertWaitlist(booking);
    return updated;
  }

  async cancelBooking(
    bookingId: string,
    requester: { id: string; role: UserRole },
    input: CancelBookingInput,
  ) {
    const booking = await this.prisma.booking.findUnique({
      where: { id: bookingId },
      include: BOOKING_INCLUDE,
    });
    if (!booking) throw new NotFoundException('Booking not found');

    const isCustomer = booking.customerId === requester.id;
    const isOwner = booking.salon.ownerId === requester.id;
    const isWorker = booking.worker.userId === requester.id;

    if (!isCustomer && !isOwner && !isWorker) {
      throw new ForbiddenException('You are not authorized to cancel this booking');
    }

    if (booking.status !== BookingStatus.PENDING && booking.status !== BookingStatus.ACCEPTED) {
      throw new BadRequestException(`Bookings in ${booking.status} status cannot be cancelled`);
    }

    if (isCustomer) {
      const windowMinutes = booking.salon.cancellationWindowMinutes ?? 120;
      const msUntilStart = booking.startTimeUtc.getTime() - Date.now();
      if (msUntilStart < windowMinutes * 60_000) {
        throw new BadRequestException(
          `Cancellation window closed. This salon requires cancellations at least ${windowMinutes} minutes before the appointment.`,
        );
      }
    }

    const updated = await this.prisma.$transaction(
      async (tx) => {
        const result = await tx.booking.update({
          where: { id: bookingId, status: booking.status, updatedAt: booking.updatedAt },
          data: {
            status: BookingStatus.CANCELLED,
            cancellationReason:
              input.reason || (isCustomer ? 'Cancelled by customer' : 'Cancelled by salon'),
          },
          include: BOOKING_INCLUDE,
        });
        const usage = await tx.membershipUsage.findUnique({ where: { bookingId } });
        if (usage && !usage.reversedAt) {
          await tx.membershipUsage.update({
            where: { bookingId, reversedAt: null },
            data: { reversedAt: new Date() },
          });
          if (usage.credit)
            await tx.customerMembership.update({
              where: { id: usage.membershipId },
              data: { remaining: { increment: 1 } },
            });
        }
        const used = await tx.loyaltyTransaction.findUnique({
          where: { bookingId_kind: { bookingId, kind: 'REDEEM' } },
        });
        if (used)
          await tx.loyaltyTransaction.create({
            data: { bookingId, accountId: used.accountId, kind: 'REFUND', points: -used.points },
          });
        return result;
      },
      { isolationLevel: 'Serializable' },
    );

    if (isCustomer) {
      await Promise.all([
        this.notificationsService.notifyUser({
          userId: updated.salon.ownerId,
          type: NotificationType.BOOKING_CANCELLED,
          title: 'Booking Cancelled by Customer',
          message: `${updated.customer.name} cancelled ${updated.serviceNameSnapshot} on ${updated.bookingDate} at ${updated.startTimeLocal} IST.`,
          bookingId: updated.id,
          salonId: updated.salonId,
          bookingPayload: updated,
        }),
        ...(updated.worker.userId !== updated.salon.ownerId
          ? [
              this.notificationsService.notifyUser({
                userId: updated.worker.userId,
                type: NotificationType.BOOKING_CANCELLED,
                title: 'Appointment Cancelled',
                message: `${updated.customer.name} cancelled their ${updated.startTimeLocal} IST appointment on ${updated.bookingDate}.`,
                bookingId: updated.id,
                salonId: updated.salonId,
                bookingPayload: updated,
              }),
            ]
          : []),
      ]);
    } else {
      await this.notificationsService.notifyUser({
        userId: updated.customerId,
        type: NotificationType.BOOKING_CANCELLED,
        title: 'Appointment Cancelled by Salon',
        message: `${updated.salon.name} cancelled your appointment on ${updated.bookingDate} at ${updated.startTimeLocal} IST.`,
        bookingId: updated.id,
        salonId: updated.salonId,
        bookingPayload: updated,
      });
    }

    this.notificationsService.emitBookingEventToSalon(updated.salonId, updated);
    await this.alertWaitlist(booking);
    return updated;
  }

  async alerts(customerId: string) {
    const proposals = await this.prisma.appointmentReschedule.findMany({
      where: {
        booking: { customerId },
        OR: [
          { status: { not: 'PENDING' } },
          {
            booking: { status: { in: ['ACCEPTED', 'PENDING'] } },
            proposedStart: { gt: new Date() },
          },
        ],
      },
      select: {
        id: true,
        previousStart: true,
        proposedStart: true,
        status: true,
        worker: { select: { user: { select: { name: true } } } },
        booking: { select: { serviceNameSnapshot: true, salon: { select: { name: true } } } },
      },
      orderBy: { createdAt: 'desc' },
      take: 50,
    });
    const waits = await this.prisma.appointmentWaitlist.findMany({
      where: { customerId, active: true, day: { gte: getTodayIstDateString() } },
      select: {
        day: true,
        serviceId: true,
        service: { select: { name: true, salon: { select: { name: true } } } },
      },
      orderBy: { day: 'asc' },
      take: 50,
    });
    return { proposals, waits };
  }

  async decide(id: string, customerId: string, accept: boolean) {
    const p = await this.prisma.appointmentReschedule.findFirst({
      where: { id, status: 'PENDING', booking: { customerId } },
    });
    if (!p) throw new NotFoundException('No active proposal');
    if (!accept) {
      const result = await this.prisma.appointmentReschedule.updateMany({
        where: { id, status: 'PENDING' },
        data: { status: 'DECLINED' },
      });
      if (!result.count) throw new ConflictException('Proposal changed');
      return result;
    }
    const { dateStr, timeStr } = utcToIstParts(p.proposedStart);
    return this.rescheduleBooking(
      p.bookingId,
      { id: customerId, role: UserRole.CUSTOMER },
      { bookingDate: dateStr, startTime: timeStr, workerId: p.workerId },
      p.id,
    );
  }

  async wait(customerId: string, serviceId: string, day: string, active: boolean) {
    const service = await this.prisma.service.findFirst({
      where: {
        id: serviceId,
        isActive: true,
        salon: { isActive: true, verificationStatus: 'APPROVED' },
      },
    });
    if ((active && !service) || day < getTodayIstDateString())
      throw new BadRequestException('Invalid date or service');
    const key = { customerId, serviceId, day };
    return this.prisma.appointmentWaitlist.upsert({
      where: { customerId_serviceId_day: key },
      create: { ...key, active },
      update: { active },
    });
  }

  private async alertWaitlist(booking: {
    serviceId: string;
    salonId: string;
    bookingDate: string;
    startTimeUtc: Date;
  }) {
    if (+booking.startTimeUtc < Date.now() + 900000) return;
    const where = { serviceId: booking.serviceId, day: booking.bookingDate, active: true };
    if (!(await this.prisma.appointmentWaitlist.count({ where }))) return;
    const available = await this.availabilityService.getAvailableSlots({
      serviceId: booking.serviceId,
      salonId: booking.salonId,
      date: booking.bookingDate,
    });
    if (!available.slots.length) return;
    await this.prisma.$transaction(async (tx) => {
      const rows = await tx.appointmentWaitlist.updateManyAndReturn({
        where,
        data: { active: false },
        select: { customerId: true },
      });
      if (rows.length)
        await tx.notification.createMany({
          data: rows.map((r) => ({
            userId: r.customerId,
            salonId: booking.salonId,
            type: 'SYSTEM' as const,
            title: 'A slot is available',
            message:
              'Check availability for ' +
              booking.bookingDate +
              ' before booking. Slots are not reserved.',
          })),
        });
    });
  }

  async rescheduleBooking(
    bookingId: string,
    requester: { id: string; role: UserRole },
    input: RescheduleBookingInput,
    proposalId?: string,
  ) {
    const booking = await this.prisma.booking.findUnique({
      where: { id: bookingId },
      include: BOOKING_INCLUDE,
    });
    if (!booking) throw new NotFoundException('Booking not found');

    const isCustomer = booking.customerId === requester.id;
    const isOwner = booking.salon.ownerId === requester.id;
    const isWorker = booking.worker.userId === requester.id;

    if (!isCustomer && !isOwner && !isWorker) {
      throw new ForbiddenException('You are not authorized to reschedule this booking');
    }

    if (booking.status !== BookingStatus.PENDING && booking.status !== BookingStatus.ACCEPTED) {
      throw new BadRequestException(`Bookings in ${booking.status} status cannot be rescheduled`);
    }

    const availability = await this.availabilityService.getAvailableSlots({
      salonId: booking.salonId,
      date: input.bookingDate,
      serviceId: booking.serviceId,
      workerId: input.workerId || booking.workerId,
      excludeBookingId: booking.id,
      durationOverride: booking.durationSnapshot,
    });

    if (!availability.isOpenForDate) {
      throw new BadRequestException(
        availability.closureReason || 'Salon is closed on the requested date',
      );
    }

    const matchingSlot = availability.slots.find((s) => s.startTime === input.startTime);
    if (!matchingSlot || matchingSlot.availableWorkers.length === 0) {
      throw new ConflictException('Requested reschedule slot is not available');
    }

    const targetWorkerId =
      input.workerId ||
      matchingSlot.availableWorkers.find((w) => w.id === booking.workerId)?.id ||
      matchingSlot.availableWorkers[0].id;

    const endTimeLocal = minutesToTimeString(
      timeStringToMinutes(input.startTime) + booking.durationSnapshot,
    );
    const startTimeUtc = istLocalToUtcDate(input.bookingDate, input.startTime);
    const endTimeUtc = istLocalToUtcDate(input.bookingDate, endTimeLocal);

    const usage = await this.prisma.membershipUsage.findUnique({
      where: { bookingId },
      include: { membership: true },
    });
    if (usage && (!usage.membership.expiresAt || startTimeUtc >= usage.membership.expiresAt))
      throw new ConflictException('Select a time within your membership term');
    const change = {
      bookingId,
      requestedBy: requester.id,
      workerId: targetWorkerId,
      previousStart: booking.startTimeUtc,
      proposedStart: startTimeUtc,
      revision: booking.rescheduleCount,
    };
    if (!isCustomer) {
      const proposal = await this.prisma.$transaction(
        async (tx) => {
          await tx.appointmentReschedule.updateMany({
            where: { bookingId, status: 'PENDING' },
            data: { status: 'SUPERSEDED' },
          });
          return tx.appointmentReschedule.create({ data: change });
        },
        { isolationLevel: 'Serializable' },
      );
      await this.notificationsService.notifyUser({
        userId: booking.customerId,
        type: NotificationType.BOOKING_RESCHEDULED,
        title: 'Please review a time change',
        message:
          booking.salon.name +
          ' proposes ' +
          input.bookingDate +
          ' at ' +
          input.startTime +
          ' IST. Your current booking is unchanged.',
        bookingId,
        salonId: booking.salonId,
        bookingPayload: booking,
      });
      return { ...booking, proposalId: proposal.id };
    }
    if (
      !proposalId &&
      +booking.startTimeUtc - Date.now() < (booking.salon.cancellationWindowMinutes ?? 120) * 60000
    )
      throw new BadRequestException('Rescheduling window has closed');
    const buffer = (booking.salon.bufferMinutes ?? 0) * 60000;
    const updated = await this.prisma.$transaction(
      async (tx) => {
        const current = await tx.booking.findUnique({ where: { id: bookingId } });
        if (
          !current ||
          current.rescheduleCount !== booking.rescheduleCount ||
          current.status !== booking.status
        )
          throw new ConflictException('Booking changed');
        if (proposalId) {
          const result = await tx.appointmentReschedule.updateMany({
            where: {
              id: proposalId,
              bookingId,
              status: 'PENDING',
              revision: booking.rescheduleCount,
              workerId: targetWorkerId,
              proposedStart: startTimeUtc,
            },
            data: { status: 'CONFIRMED' },
          });
          if (!result.count) throw new ConflictException('Proposal no longer active');
        } else {
          await tx.appointmentReschedule.updateMany({
            where: { bookingId, status: 'PENDING' },
            data: { status: 'SUPERSEDED' },
          });
          await tx.appointmentReschedule.create({ data: { ...change, status: 'CONFIRMED' } });
        }
        const conflict = await tx.booking.findFirst({
          where: {
            id: { not: booking.id },
            workerId: targetWorkerId,
            status: { in: [BookingStatus.PENDING, BookingStatus.ACCEPTED] },
            startTimeUtc: { lt: new Date(+endTimeUtc + buffer) },
            endTimeUtc: { gt: new Date(+startTimeUtc - buffer) },
          },
          select: { id: true },
        });

        if (
          conflict ||
          (await tx.queueEntry.findFirst({
            where: {
              workerId: targetWorkerId,
              status: { in: ['CALLED', 'IN_SERVICE'] },
              endsAt: { gt: new Date(+startTimeUtc - buffer) },
            },
          }))
        ) {
          throw new ConflictException('Requested reschedule time conflicts with another booking');
        }

        return tx.booking.update({
          where: { id: booking.id },
          data: {
            workerId: targetWorkerId,
            bookingDate: input.bookingDate,
            startTimeLocal: input.startTime,
            endTimeLocal,
            startTimeUtc,
            endTimeUtc,
            rescheduleCount: { increment: 1 },
            status: proposalId ? booking.status : BookingStatus.PENDING,
            ...(input.reason ? { notes: input.reason } : {}),
          },
          include: BOOKING_INCLUDE,
        });
      },
      { isolationLevel: Prisma.TransactionIsolationLevel.Serializable },
    );

    if (isCustomer) {
      await Promise.all([
        this.notificationsService.notifyUser({
          userId: updated.salon.ownerId,
          type: NotificationType.BOOKING_RESCHEDULED,
          title: 'Booking Rescheduled by Customer',
          message: `${updated.customer.name} rescheduled ${updated.serviceNameSnapshot} to ${updated.bookingDate} at ${updated.startTimeLocal} IST.`,
          bookingId: updated.id,
          salonId: updated.salonId,
          bookingPayload: updated,
        }),
        ...(updated.worker.userId !== updated.salon.ownerId
          ? [
              this.notificationsService.notifyUser({
                userId: updated.worker.userId,
                type: NotificationType.BOOKING_RESCHEDULED,
                title: 'Appointment Rescheduled',
                message: `${updated.customer.name} moved their appointment to ${updated.bookingDate} at ${updated.startTimeLocal} IST.`,
                bookingId: updated.id,
                salonId: updated.salonId,
                bookingPayload: updated,
              }),
            ]
          : []),
      ]);
    }
    if (booking.workerId !== updated.workerId)
      await this.notificationsService.notifyUser({
        userId: booking.worker.userId,
        type: NotificationType.BOOKING_RESCHEDULED,
        title: 'Appointment reassigned',
        message:
          'The appointment at ' +
          booking.startTimeLocal +
          ' on ' +
          booking.bookingDate +
          ' moved to another stylist.',
        salonId: booking.salonId,
      });
    await this.alertWaitlist(booking);
    this.notificationsService.emitBookingEventToSalon(updated.salonId, updated);
    return updated;
  }

  async alternatives(bookingId:string, requester:{id:string;role:UserRole},date:string) {
    const b=await this.loadAndAuthorizeManager(bookingId,requester);
    if(b.status!=='PENDING'&&b.status!=='ACCEPTED') throw new BadRequestException('Appointment closed');
    return this.availabilityService.getAvailableSlots({salonId:b.salonId,serviceId:b.serviceId,date,excludeBookingId:b.id,durationOverride:b.durationSnapshot});
  }

  async noShow(bookingId:string,requester:{id:string;role:UserRole}) {
    const b=await this.loadAndAuthorizeManager(bookingId,requester);
    if(b.status!=='ACCEPTED'||+b.endTimeUtc>Date.now()) throw new BadRequestException('Only after an accepted appointment ends');
    const updated=await this.prisma.$transaction(async tx=>{
      const result=await tx.booking.update({where:{id:b.id,status:'ACCEPTED',updatedAt:b.updatedAt},data:{status:'NO_SHOW'},include:BOOKING_INCLUDE});
      await tx.appointmentReschedule.updateMany({where:{bookingId,status:'PENDING'},data:{status:'SUPERSEDED'}});
      return result;
    });
    await this.notificationsService.notifyUser({userId:b.customerId,type:NotificationType.SYSTEM,title:'Missed appointment',message:b.salon.name+' marked your '+b.bookingDate+' appointment as missed. Contact support if this is incorrect.',bookingId,salonId:b.salonId,bookingPayload:updated});
    this.notificationsService.emitBookingEventToSalon(b.salonId,updated);
    return updated;
  }

  async completeBooking(bookingId: string, requester: { id: string; role: UserRole }) {
    const booking = await this.loadAndAuthorizeManager(bookingId, requester);
    if (booking.status !== BookingStatus.ACCEPTED) {
      throw new BadRequestException(
        `Only ACCEPTED bookings can be marked completed (current: ${booking.status})`,
      );
    }

    const updated = await this.prisma.$transaction(
      async (tx) => {
        const result = await tx.booking.update({
          where: { id: bookingId, status: booking.status, updatedAt: booking.updatedAt },
          data: {
            status: BookingStatus.COMPLETED,
            completedAt: new Date(),
          },
          include: BOOKING_INCLUDE,
        });
        await earn(tx, result);
        return result;
      },
      { isolationLevel: 'Serializable' },
    );

    await this.notificationsService.notifyUser({
      userId: updated.customerId,
      type: NotificationType.BOOKING_COMPLETED,
      title: 'Appointment Completed',
      message: `Thank you for visiting ${updated.salon.name}! Share a review for your ${updated.serviceNameSnapshot}.`,
      bookingId: updated.id,
      salonId: updated.salonId,
      bookingPayload: updated,
    });
    this.notificationsService.emitBookingEventToSalon(updated.salonId, updated);

    return updated;
  }

  private async assertSalonManagerAccess(
    salonId: string,
    requester: { id: string; role: UserRole },
  ) {
    const salon = await this.prisma.salon.findUnique({
      where: { id: salonId },
      select: { id: true, ownerId: true },
    });
    if (!salon) throw new NotFoundException('Salon not found');

    if (requester.role === UserRole.ADMIN) return salon;
    if (requester.role === UserRole.SALON_OWNER && salon.ownerId === requester.id) {
      return salon;
    }
    if (requester.role === UserRole.WORKER) {
      const worker = await this.prisma.workerProfile.findUnique({
        where: { userId: requester.id },
        select: { salonId: true },
      });
      if (worker?.salonId === salon.id) return salon;
    }

    throw new ForbiddenException('You are not authorized to manage bookings for this salon');
  }

  private async loadAndAuthorizeManager(
    bookingId: string,
    requester: { id: string; role: UserRole },
  ) {
    const booking = await this.prisma.booking.findUnique({
      where: { id: bookingId },
      include: BOOKING_INCLUDE,
    });
    if (!booking) throw new NotFoundException('Booking not found');

    const isOwner =
      requester.role === UserRole.SALON_OWNER && booking.salon.ownerId === requester.id;
    const isAssignedWorker =
      requester.role === UserRole.WORKER && booking.worker.userId === requester.id;

    if (!isOwner && !isAssignedWorker) {
      throw new ForbiddenException(
        'Only the salon owner or assigned stylist can manage this booking',
      );
    }

    return booking;
  }
}
