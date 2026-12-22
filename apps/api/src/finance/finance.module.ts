import {
  BadRequestException,
  Body,
  Controller,
  Get,
  Module,
  Param,
  Post,
  Query,
} from '@nestjs/common';
import { ApiBearerAuth, ApiTags, ApiOperation } from '@nestjs/swagger';
import { UserRole, istLocalToUtcDate } from '@stylehub/shared';
import { z } from 'zod';
import { PrismaService } from '../prisma/prisma.service';
import {
  CurrentUser,
  RequestUser,
} from '../common/decorators/current-user.decorator';
import { Roles } from '../common/decorators/roles.decorator';
import { ZodValidationPipe } from '../common/pipes/zod-validation.pipe';
import { branchRole } from '../salons/operations.controller';
const expense = z
  .object({
    requestId: z.string().uuid(),
    day: z.string().date(),
    note: z.string().trim().max(160),
    amount: z
      .number()
      .positive()
      .max(100000000)
      .refine((n) => Math.abs(n * 100 - Math.round(n * 100)) < 0.000001),
    category: z.enum([
      'Salary',
      'Rent',
      'Electricity',
      'Purchases',
      'Equipment',
      'Maintenance',
      'Marketing',
      'Other',
    ]),
  })
  .strict();
export function range(start: string, end: string) {
  if (
    !z.string().date().safeParse(start).success ||
    !z.string().date().safeParse(end).success ||
    start > end ||
    Date.parse(end) - Date.parse(start) > 366 * 86400000
  )
    throw new BadRequestException('Choose an ordered period within 367 days');
  return {
    gte: istLocalToUtcDate(start, '00:00'),
    lt: new Date(+istLocalToUtcDate(end, '00:00') + 86400000),
  };
}
export const round = (amount: number) => Math.round(amount * 100) / 100;
@ApiBearerAuth('access-token')
@ApiTags('Finance')
@Roles(UserRole.SALON_OWNER)
@Controller('finance/:id')
export class FinanceController {
  constructor(private db: PrismaService) {}
  @Post()
  @ApiOperation({ summary: 'Record an expense once by request ID' })
  async add(
    @Param('id') salonId: string,
    @CurrentUser() user: RequestUser,
    @Body(new ZodValidationPipe(expense)) data: z.infer<typeof expense>,
  ) {
    await branchRole(this.db, salonId, user);
    return this.db.expense.createMany({
      data: [{ ...data, salonId }],
      skipDuplicates: true,
    });
  }
  @Get()
  @ApiOperation({
    summary: 'Management statement by payment evidence, India dates inclusive',
  })
  async report(
    @Param('id') salonId: string,
    @CurrentUser() user: RequestUser,
    @Query('start') start: string,
    @Query('end') end: string,
  ) {
    await branchRole(this.db, salonId, user);
    const period = range(start, end);
    const [visits, items, plans, expenses] = await this.db.$transaction(
      [
        this.db.booking.findMany({
          where: { salonId, status: 'COMPLETED', completedAt: period },
          select: {
            priceSnapshot: true,
            redemption: { select: { discount: true } },
            membershipUsage: { select: { discount: true } },
            points: { where: { kind: 'REDEEM' }, select: { discount: true } },
          },
        }),
        this.db.productOrderItem.findMany({
          where: {
            product: { salonId },
            order: { status: 'CONFIRMED', createdAt: period },
          },
          select: { quantity: true, unitPriceSnapshot: true },
        }),
        this.db.customerMembership.findMany({
          where: {
            plan: { salonId },
            paidAt: period,
            status: { in: ['ACTIVE', 'EXPIRED'] },
          },
          select: { plan: { select: { pricePaise: true } } },
        }),
        this.db.expense.findMany({
          where: { salonId, day: { gte: start, lte: end } },
          orderBy: { day: 'desc' },
        }),
      ],
      { isolationLevel: 'RepeatableRead' },
    );
    const appointments = round(visits.reduce((n, b) => n + b.priceSnapshot, 0)),
      products = round(
        items.reduce((n, i) => n + i.quantity * i.unitPriceSnapshot, 0),
      );
    const discounts = round(
      visits.reduce(
        (n, b) =>
          n +
          Number(b.redemption?.discount ?? 0) +
          Number(b.membershipUsage?.discount ?? 0) +
          Number(b.points[0]?.discount ?? 0),
        0,
      ),
    );
    const captured = round(
      plans.reduce((n, p) => n + p.plan.pricePaise, 0) / 100,
    );
    const costs = round(expenses.reduce((n, e) => n + Number(e.amount), 0));
    return {
      appointments,
      products,
      discounts,
      captured,
      costs,
      estimated: round(appointments + products + captured - costs),
      expenses,
    };
  }
}
@Module({ controllers: [FinanceController] })
export class FinanceModule {}
