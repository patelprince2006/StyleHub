import {
  BadRequestException,
  Body,
  ConflictException,
  Controller,
  ForbiddenException,
  Get,
  Module,
  Param,
  Patch,
  Post,
  Put,
} from '@nestjs/common';
import { ApiBearerAuth, ApiTags, ApiOperation } from '@nestjs/swagger';
import { UserRole } from '@stylehub/shared';
import { z } from 'zod';
import { PrismaService } from '../prisma/prisma.service';
import { CurrentUser, RequestUser } from '../common/decorators/current-user.decorator';
import { Public } from '../common/decorators/public.decorator';
import { Roles } from '../common/decorators/roles.decorator';
import { ZodValidationPipe } from '../common/pipes/zod-validation.pipe';
import { branchRole } from '../salons/operations.controller';

const code = z
  .string()
  .trim()
  .toUpperCase()
  .regex(/^[A-Z0-9_-]{3,30}$/);
const positive = z.number().int().min(1).max(1000000);
const schema = z
  .object({
    code,
    minimum: positive.or(z.literal(0)),
    maximum: positive,
    value: positive,
    percent: z.boolean(),
    firstOnly: z.boolean(),
    membersOnly: z.boolean(),
    start: z.string().datetime(),
    end: z.string().datetime(),
    services: z.array(z.string()).max(100),
    usageLimit: positive,
    perCustomer: positive,
  })
  .strict()
  .refine(
    (c) =>
      Date.parse(c.end) > Date.parse(c.start) &&
      c.perCustomer <= c.usageLimit &&
      (!c.percent || c.value <= 100),
    'Invalid dates, percentage or limits',
  );
export function discount(
  price: number,
  c: { minimum: number; maximum: number; value: number; percent: boolean },
) {
  const paise = Math.round(price * 100);
  if (paise < c.minimum * 100) return 0;
  return (
    Math.min(
      paise,
      c.maximum * 100,
      c.percent ? Math.round((paise * c.value) / 100) : c.value * 100,
    ) / 100
  );
}
@ApiBearerAuth('access-token')
@ApiTags('Coupons')
@Controller('coupons')
export class CouponsController {
  @Public()
  @Get('discover/current')
  @ApiOperation({ summary: 'Public, currently eligible branch promotions' })
  discover() {
    const now = new Date();
    return this.db.coupon
      .findMany({
        where: {
          active: true,
          start: { lte: now },
          end: { gt: now },
          salon: { isActive: true, verificationStatus: 'APPROVED' },
        },
        orderBy: { end: 'asc' },
        take: 30,
        select: {
          id: true,
          salonId: true,
          salon: { select: { name: true } },
          code: true,
          percent: true,
          value: true,
          minimum: true,
          maximum: true,
          firstOnly: true,
          membersOnly: true,
          usageLimit: true,
          _count: { select: { uses: true } },
          services: { select: { name: true } },
        },
      })
      .then((rows) =>
        rows
          .filter((c) => c._count.uses < c.usageLimit)
          .slice(0, 6)
          .map(({ _count, usageLimit, ...c }) => c),
      );
  }
  constructor(private db: PrismaService) {}
  @Roles(UserRole.SALON_OWNER)
  @Get(':id')
  @ApiOperation({
    summary: 'Campaigns and recent redemptions in an owned branch',
  })
  async list(@Param('id') salonId: string, @CurrentUser() user: RequestUser) {
    await branchRole(this.db, salonId, user);
    return this.db.coupon.findMany({
      where: { salonId },
      include: {
        services: { select: { id: true } },
        _count: { select: { uses: true } },
        uses: {
          take: 50,
          orderBy: { createdAt: 'desc' },
          select: {
            id: true,
            discount: true,
            booking: {
              select: { bookingCode: true, status: true, priceSnapshot: true },
            },
          },
        },
      },
      orderBy: { createdAt: 'desc' },
    });
  }
  @Roles(UserRole.SALON_OWNER)
  @Put(':id')
  @ApiOperation({ summary: 'Create or revise terms by branch and code' })
  async save(
    @Param('id') salonId: string,
    @CurrentUser() user: RequestUser,
    @Body(new ZodValidationPipe(schema)) input: z.infer<typeof schema>,
  ) {
    await branchRole(this.db, salonId, user);
    const { services, ...fields } = input;
    if (
      (await this.db.service.count({
        where: { id: { in: services }, salonId },
      })) !== services.length
    )
      throw new ForbiddenException();
    const links = services.map((id) => ({ id }));
    return this.db.coupon.upsert({
      where: { salonId_code: { salonId, code: fields.code } },
      create: { ...fields, salonId, services: { connect: links } },
      update: { ...fields, services: { set: links } },
    });
  }
  @Roles(UserRole.SALON_OWNER)
  @Patch(':id')
  @ApiOperation({ summary: 'Enable or disable a campaign' })
  toggle(
    @Param('id') id: string,
    @CurrentUser() user: RequestUser,
    @Body(new ZodValidationPipe(z.object({ active: z.boolean() })))
    data: { active: boolean },
  ) {
    return this.db.coupon.update({
      where: { id, salon: { ownerId: user.id } },
      data,
    });
  }
  @Roles(UserRole.CUSTOMER)
  @Post('apply/:id')
  @ApiOperation({ summary: 'Apply one eligible code to an accepted booking' })
  apply(
    @Param('id') id: string,
    @CurrentUser() user: RequestUser,
    @Body(new ZodValidationPipe(z.object({ code }).strict()))
    input: { code: string },
  ) {
    return this.db.$transaction(
      async (tx) => {
        const customerId = user.id;
        const b = await tx.booking.findFirst({
          where: {
            id,
            customerId,
            status: 'ACCEPTED',
            membershipUsage: null,
            redemption: null,
            points: { none: { kind: 'REDEEM' } },
          },
        });
        if (!b) throw new ConflictException('Booking ineligible or already discounted');
        const now = new Date(),
          salonId = b.salonId;
        const c = await tx.coupon.findFirst({
          where: {
            salonId,
            code: input.code,
            active: true,
            start: { lte: now },
            end: { gt: now },
            OR: [{ services: { none: {} } }, { services: { some: { id: b.serviceId } } }],
          },
          include: { _count: { select: { uses: true } } },
        });
        if (!c) throw new BadRequestException('Invalid or expired code');
        const amount = discount(b.priceSnapshot, c);
        if (
          !amount ||
          c._count.uses >= c.usageLimit ||
          (await tx.couponRedemption.count({
            where: { couponId: c.id, customerId },
          })) >= c.perCustomer
        )
          throw new BadRequestException('Spend or usage limit not satisfied');
        if (
          c.firstOnly &&
          (await tx.booking.count({
            where: { salonId, customerId, status: 'COMPLETED' },
          }))
        )
          throw new BadRequestException('First visit only');
        if (
          c.membersOnly &&
          !(await tx.customerMembership.count({
            where: {
              customerId,
              plan: { salonId },
              status: 'ACTIVE',
              startsAt: { lte: now },
              expiresAt: { gt: now },
            },
          }))
        )
          throw new BadRequestException('Active membership required');
        await tx.couponRedemption.create({
          data: { bookingId: id, customerId, couponId: c.id, discount: amount },
        });
        return tx.booking.update({
          where: { id, status: 'ACCEPTED' },
          data: { priceSnapshot: { decrement: amount } },
          select: { priceSnapshot: true },
        });
      },
      { isolationLevel: 'Serializable' },
    );
  }
}
@Module({ controllers: [CouponsController] })
export class CouponsModule {}
