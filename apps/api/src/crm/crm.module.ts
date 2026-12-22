import {
  Body,
  Controller,
  ForbiddenException,
  Get,
  Module,
  Param,
  Post,
  Put,
  Query,
} from '@nestjs/common';
import { ApiBearerAuth, ApiTags, ApiOperation } from '@nestjs/swagger';
import { UserRole, getTodayIstDateString } from '@stylehub/shared';
import { z } from 'zod';
import { PrismaService } from '../prisma/prisma.service';
import {
  CurrentUser,
  RequestUser,
} from '../common/decorators/current-user.decorator';
import { Roles } from '../common/decorators/roles.decorator';
import { ZodValidationPipe } from '../common/pipes/zod-validation.pipe';
import { branchRole } from '../salons/operations.controller';
import { balance } from '../loyalty/loyalty.module';
const preference = z
  .object({
    marketing: z.boolean(),
    birthday: z
      .string()
      .regex(/^\d{2}-\d{2}$/)
      .refine(
        (s) =>
          z
            .string()
            .date()
            .safeParse('2000-' + s).success,
      )
      .nullable(),
  })
  .strict();
const send = z
  .object({
    customerId: z.string().min(1),
    kind: z.enum([
      'Promotion',
      'Birthday',
      'Renewal',
      'Revisit',
      'Appointment',
    ]),
    message: z.string().trim().min(3).max(240),
  })
  .strict();
export function common(values: string[]) {
  const counts = new Map<string, number>();
  for (const v of values) counts.set(v, (counts.get(v) ?? 0) + 1);
  return [...counts].sort((a, b) => b[1] - a[1])[0]?.[0] ?? null;
}
@ApiTags('Customers')
@ApiBearerAuth('access-token')
@Controller('crm/:id')
export class CrmController {
  constructor(private db: PrismaService) {}
  @Get('preferences')
  @Roles(UserRole.CUSTOMER)
  prefs(@Param('id') salonId: string, @CurrentUser() user: RequestUser) {
    return this.db.notificationPreference.findUnique({
      where: { customerId_salonId: { customerId: user.id, salonId } },
    });
  }
  @Put('preferences')
  @Roles(UserRole.CUSTOMER)
  set(
    @Param('id') salonId: string,
    @CurrentUser() user: RequestUser,
    @Body(new ZodValidationPipe(preference)) data: z.infer<typeof preference>,
  ) {
    const key = { customerId: user.id, salonId };
    if (!data.marketing) data.birthday = null;
    return this.db.notificationPreference.upsert({
      where: { customerId_salonId: key },
      create: { ...key, ...data },
      update: data,
    });
  }
  @Get()
  @Roles(UserRole.SALON_OWNER)
  @ApiOperation({
    summary: 'Location customer directory, 20 contacts per page',
  })
  async list(
    @Param('id') salonId: string,
    @CurrentUser() user: RequestUser,
    @Query('q') q = '',
    @Query('page') page = '1',
  ) {
    await branchRole(this.db, salonId, user);
    const now = new Date();
    const clients = await this.db.user.findMany({
      where: {
        role: 'CUSTOMER',
        name: { contains: String(q).slice(0, 80), mode: 'insensitive' },
        OR: [
          { customerBookings: { some: { salonId } } },
          {
            productOrders: {
              some: { items: { some: { product: { salonId } } } },
            },
          },
          {
            memberships: { some: { plan: { salonId }, paidAt: { not: null } } },
          },
        ],
      },
      orderBy: [{ name: 'asc' }, { id: 'asc' }],
      take: 20,
      skip:
        Math.max(0, Math.min(50000, Math.floor(Number(page) || 1) - 1)) * 20,
      select: {
        name: true,
        phone: true,
        email: true,
        id: true,
        preferences: {
          where: { salonId },
          select: { marketing: true, birthday: true },
        },
        customerBookings: {
          where: { salonId },
          orderBy: { startTimeUtc: 'desc' },
          select: {
            id: true,
            status: true,
            bookingDate: true,
            priceSnapshot: true,
            serviceNameSnapshot: true,
            worker: { select: { user: { select: { name: true } } } },
          },
        },
        reviews: {
          where: { salonId },
          select: { rating: true, comment: true },
          take: 5,
          orderBy: { createdAt: 'desc' },
        },
        productOrders: {
          where: {
            items: { some: { product: { salonId } } },
            status: 'CONFIRMED',
          },
          select: {
            items: {
              where: { product: { salonId } },
              select: {
                productNameSnapshot: true,
                unitPriceSnapshot: true,
                quantity: true,
              },
            },
          },
        },
        memberships: {
          where: {
            plan: { salonId },
            status: 'ACTIVE',
            startsAt: { lte: now },
            expiresAt: { gt: now },
          },
          select: { expiresAt: true, plan: { select: { name: true } } },
        },
        loyalty: {
          where: { salonId },
          select: {
            ledger: { orderBy: [{ createdAt: 'asc' }, { id: 'asc' }] },
          },
        },
        notifications: {
          where: { salonId, title: { startsWith: 'Salon | ' } },
          orderBy: { createdAt: 'desc' },
          take: 10,
          select: { id: true, title: true, message: true, createdAt: true },
        },
      },
    });
    return clients.map((c) => {
      const done = c.customerBookings.filter((b) => b.status === 'COMPLETED');
      const products = c.productOrders.flatMap((o) => o.items);
      const value =
        done.reduce((n, b) => n + b.priceSnapshot, 0) +
        products.reduce((n, i) => n + i.unitPriceSnapshot * i.quantity, 0);
      const last = done[0]?.bookingDate;
      const segments = [
        done.length < 2 ? 'New' : 'Regular',
        done.length >= 10 ? 'VIP' : '',
        value >= 10000 ? 'High value' : '',
        last && +now - Date.parse(last) > 90 * 86400000 ? 'Inactive' : '',
        c.memberships.length ? 'Member' : '',
      ].filter(Boolean);
      return {
        name: c.name,
        email: c.email,
        phone: c.phone,
        id: c.id,
        marketing: c.preferences[0]?.marketing ?? false,
        birthday:
          c.preferences[0]?.birthday === getTodayIstDateString().slice(5),
        points: balance(c.loyalty[0]?.ledger ?? []).available,
        history: c.customerBookings.slice(0, 30),
        products: products.slice(0, 30),
        value,
        last,
        segments,
        member: c.memberships.map((m) => m.plan.name).join(', '),
        reviews: c.reviews,
        notifications: c.notifications,
        service: common(done.map((b) => b.serviceNameSnapshot)),
        stylist: common(done.map((b) => b.worker.user.name)),
      };
    });
  }
  @Post('engage')
  @Roles(UserRole.SALON_OWNER)
  @ApiOperation({ summary: 'Send an opted-in branch-specific in-app message' })
  async engage(
    @Param('id') salonId: string,
    @CurrentUser() user: RequestUser,
    @Body(new ZodValidationPipe(send)) data: z.infer<typeof send>,
  ) {
    await branchRole(this.db, salonId, user);
    const { customerId, kind, message } = data;
    return this.db.$transaction(
      async (tx) => {
        const allowed = await tx.notificationPreference.findFirst({
          where: {
            salonId,
            customerId,
            marketing: true,
            ...(kind === 'Birthday'
              ? { birthday: getTodayIstDateString().slice(5) }
              : {}),
            customer: {
              OR: [
                { customerBookings: { some: { salonId } } },
                {
                  productOrders: {
                    some: { items: { some: { product: { salonId } } } },
                  },
                },
                {
                  memberships: {
                    some: { plan: { salonId }, paidAt: { not: null } },
                  },
                },
              ],
            },
          },
        });
        if (!allowed)
          throw new ForbiddenException('Consent or relationship unavailable');
        return tx.notification.create({
          data: {
            userId: customerId,
            salonId,
            type: 'SYSTEM',
            title: 'Salon | ' + kind,
            message,
          },
          select: { id: true },
        });
      },
      { isolationLevel: 'Serializable' },
    );
  }
}
@Module({ controllers: [CrmController] })
export class CrmModule {}
