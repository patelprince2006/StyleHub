import {
  Module,
  ForbiddenException,
  ConflictException,
  Controller,
  Param,
  Get,
  Post,
  Body,
  Put,
} from '@nestjs/common';
import { ApiBearerAuth, ApiTags, ApiOperation } from '@nestjs/swagger';
import { Booking, Prisma, LoyaltyTransaction } from '@prisma/client';
import { UserRole } from '@stylehub/shared';
import { z } from 'zod';
import { PrismaService } from '../prisma/prisma.service';
import { CurrentUser, RequestUser } from '../common/decorators/current-user.decorator';
import { Roles } from '../common/decorators/roles.decorator';
import { ZodValidationPipe } from '../common/pipes/zod-validation.pipe';
import { branchRole } from '../salons/operations.controller';

const amount = z.number().int().positive().max(1000000);
const rules = z
  .object({
    enabled: z.boolean(),
    spend: amount,
    earn: amount,
    firstBonus: amount.or(z.literal(0)),
    redeem: amount,
    discount: amount,
    expiryDays: amount.max(3650),
    thresholds: z
      .array(amount)
      .length(3)
      .refine((a) => a[0] < a[1] && a[1] < a[2]),
  })
  .strict();
const tiers = { orderBy: { threshold: 'asc' as const } };
const ledger = {
  orderBy: [{ createdAt: 'asc' as const }, { id: 'asc' as const }],
};
export function balance(
  rows: (Pick<LoyaltyTransaction, 'kind' | 'points' | 'createdAt' | 'expiresAt' | 'bookingId'> &
    Partial<Pick<LoyaltyTransaction, 'orderId' | 'membershipId'>>)[],
  now = new Date(),
) {
  const credits: { amount: number; expires: number }[] = [];
  let earned = 0,
    redeemed = 0;
  const refunded = new Set(rows.filter((r) => r.kind === 'REFUND').map((r) => r.bookingId));
  const source = (r: (typeof rows)[number]) =>
    r.orderId
      ? 'order/' + r.orderId
      : r.membershipId
        ? 'membership/' + r.membershipId
        : 'booking/' + r.bookingId;
  const reversed = new Set(rows.filter((r) => r.kind === 'REVERSE').map(source));
  let debt = 0;
  for (const r of rows) {
    if (r.kind === 'EARN') {
      if (reversed.has(source(r))) continue;
      earned += r.points;
      const repayment = Math.min(debt, r.points);
      debt -= repayment;
      credits.push({
        amount: r.points - repayment,
        expires: r.expiresAt?.getTime() ?? Infinity,
      });
    }
    if (r.kind === 'REDEEM' && !refunded.has(r.bookingId)) {
      let remaining = -r.points;
      redeemed += remaining;
      for (const c of credits) {
        if (c.expires <= +r.createdAt) continue;
        const use = Math.min(c.amount, remaining);
        c.amount -= use;
        remaining -= use;
        if (!remaining) break;
      }
      debt += remaining;
    }
  }
  let available = 0,
    expiring = 0;
  for (const c of credits)
    if (c.expires > +now) {
      available += c.amount;
      if (c.expires <= +now + 30 * 86400000) expiring += c.amount;
    }
  return { available, earned, redeemed, expiring };
}
export async function awardPurchase(
  tx: Prisma.TransactionClient,
  customerId: string,
  salonId: string,
  paise: number,
  source: { orderId: string } | { membershipId: string },
) {
  const program = await tx.loyaltyProgram.findUnique({ where: { salonId } });
  if (!program?.enabled) return;
  const points = Math.floor(paise / (100 * program.spend)) * program.earn;
  if (!points) return;
  const key = { customerId, salonId };
  const account = await tx.loyaltyAccount.upsert({
    where: { customerId_salonId: key },
    create: key,
    update: {},
  });
  await tx.loyaltyTransaction.create({
    data: {
      accountId: account.id,
      ...source,
      kind: 'EARN',
      points,
      expiresAt: new Date(Date.now() + 86400000 * program.expiryDays),
    },
  });
}
export async function earn(tx: Prisma.TransactionClient, b: Booking) {
  const p = await tx.loyaltyProgram.findUnique({
    where: { salonId: b.salonId },
  });
  if (!p?.enabled || b.status !== 'COMPLETED') return;
  const key = { customerId: b.customerId, salonId: b.salonId };
  const account = await tx.loyaltyAccount.upsert({
    where: { customerId_salonId: key },
    create: key,
    update: {},
  });
  const previous = await tx.booking.count({
    where: { ...key, status: 'COMPLETED', id: { not: b.id } },
  });
  const points =
    Math.floor(b.priceSnapshot / p.spend) * p.earn + (previous === 0 ? p.firstBonus : 0);
  if (points < 1) return;
  await tx.loyaltyTransaction.create({
    data: {
      accountId: account.id,
      bookingId: b.id,
      kind: 'EARN',
      points,
      expiresAt: new Date(Date.now() + 86400000 * p.expiryDays),
    },
  });
  await tx.notification.create({
    data: {
      userId: b.customerId,
      salonId: b.salonId,
      type: 'SYSTEM',
      title: 'Loyalty points',
      message: 'You earned ' + points + ' points for your appointment.',
    },
  });
}
@ApiTags('Rewards')
@ApiBearerAuth('access-token')
@Controller('rewards')
export class RewardsController {
  constructor(private db: PrismaService) {}
  @Get('mine')
  @Roles(UserRole.CUSTOMER)
  @ApiOperation({
    summary: 'My branch balances, history and eligible appointments',
  })
  async mine(@CurrentUser() user: RequestUser) {
    const accounts = await this.db.loyaltyAccount.findMany({
      where: { customerId: user.id },
      include: {
        ledger,
        program: { include: { salon: { select: { name: true } }, tiers } },
      },
    });
    const eligible = await this.db.booking.findMany({
      where: {
        customerId: user.id,
        status: 'ACCEPTED',
        redemption: null,
        membershipUsage: null,
        points: { none: { kind: 'REDEEM' } },
      },
      select: {
        id: true,
        salonId: true,
        bookingDate: true,
        serviceNameSnapshot: true,
        priceSnapshot: true,
      },
    });
    return accounts.map((a) => {
      const totals = balance(a.ledger);
      const program = a.program;
      return {
        ...totals,
        program,
        history: a.ledger.slice(-50).reverse(),
        bookings: eligible.filter(
          (b) => b.salonId === a.salonId && b.priceSnapshot >= program.discount,
        ),
        tier: program.tiers.filter((t) => t.threshold <= totals.earned).pop()?.name,
        next: program.tiers.find((t) => t.threshold > totals.earned),
      };
    });
  }
  @Get(':id')
  @Roles(UserRole.SALON_OWNER)
  @ApiOperation({ summary: 'Read reward configuration for an owned location' })
  async config(@Param('id') salonId: string, @CurrentUser() user: RequestUser) {
    await branchRole(this.db, salonId, user);
    return this.db.loyaltyProgram.findUnique({
      where: { salonId },
      include: { tiers },
    });
  }
  @Put(':id')
  @Roles(UserRole.SALON_OWNER)
  @ApiOperation({
    summary: 'Configure branch earn, expiration, redemption and tier thresholds',
  })
  async configure(
    @Param('id') salonId: string,
    @CurrentUser() user: RequestUser,
    @Body(new ZodValidationPipe(rules)) input: z.infer<typeof rules>,
  ) {
    await branchRole(this.db, salonId, user);
    const { thresholds, ...fields } = input;
    const create = ['Bronze', 'Silver', 'Gold', 'Platinum'].map((name, i) => ({
      name,
      threshold: [0, ...thresholds][i],
    }));
    return this.db.loyaltyProgram.upsert({
      where: { salonId },
      create: { salonId, ...fields, tiers: { create } },
      update: { ...fields, tiers: { deleteMany: {}, create } },
      include: { tiers },
    });
  }
  @Post('redeem/:id')
  @Roles(UserRole.CUSTOMER)
  @ApiOperation({
    summary: 'Apply one branch reward to an accepted appointment',
  })
  async redeem(@Param('id') id: string, @CurrentUser() user: RequestUser) {
    return this.db.$transaction(
      async (tx) => {
        const b = await tx.booking.findFirst({
          where: {
            id,
            customerId: user.id,
            status: 'ACCEPTED',
            redemption: null,
            membershipUsage: null,
            points: { none: { kind: 'REDEEM' } },
          },
        });
        if (!b) throw new ForbiddenException('No eligible appointment');
        const a = await tx.loyaltyAccount.findUnique({
          where: {
            customerId_salonId: { customerId: user.id, salonId: b.salonId },
          },
          include: { program: true, ledger },
        });
        if (
          !a ||
          !a.program.enabled ||
          balance(a.ledger).available < a.program.redeem ||
          b.priceSnapshot < a.program.discount
        )
          throw new ConflictException('Reward unavailable');
        const { discount, redeem } = a.program;
        await tx.loyaltyTransaction.create({
          data: {
            bookingId: id,
            accountId: a.id,
            kind: 'REDEEM',
            points: -redeem,
            discount,
          },
        });
        return tx.booking.update({
          where: { id, status: 'ACCEPTED' },
          data: { priceSnapshot: { decrement: discount } },
          select: { priceSnapshot: true },
        });
      },
      { isolationLevel: 'Serializable' },
    );
  }
}
@Module({ controllers: [RewardsController] })
export class LoyaltyModule {}
