import { Controller, Get, Module, Param, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiTags, ApiOperation } from '@nestjs/swagger';
import {
  UserRole,
  utcToIstParts,
  getTodayIstDateString,
} from '@stylehub/shared';
import { PrismaService } from '../prisma/prisma.service';
import {
  CurrentUser,
  RequestUser,
} from '../common/decorators/current-user.decorator';
import { Roles } from '../common/decorators/roles.decorator';
import { branchRole } from '../salons/operations.controller';
import { range, round } from '../finance/finance.module';
export function group<T>(
  rows: T[],
  label: (r: T) => string,
  value: (r: T) => number = () => 1,
) {
  const map = new Map<string, number>();
  for (const r of rows) {
    const k = label(r);
    map.set(k, (map.get(k) ?? 0) + value(r));
  }
  return [...map]
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([name, n]) => ({ name, value: round(n) }));
}
@ApiTags('Analytics')
@ApiBearerAuth('access-token')
@Roles(UserRole.SALON_OWNER)
@Controller('analytics/:id')
export class AnalyticsController {
  constructor(private db: PrismaService) {}
  @Get()
  @ApiOperation({
    summary:
      'Appointment, customer and order trends by India date and owner scope',
  })
  async get(
    @CurrentUser() user: RequestUser,
    @Param('id') id: string,
    @Query('start') start: string,
    @Query('end') end: string,
    @Query('worker') worker?: string,
    @Query('service') service?: string,
  ) {
    const dates = range(start, end);
    if (id !== 'all') await branchRole(this.db, id, user);
    const where = { ownerId: user.id, ...(id === 'all' ? {} : { id }) };
    const branches = await this.db.salon.findMany({
      where,
      select: {
        id: true,
        name: true,
        city: true,
        services: { select: { id: true, name: true } },
        workers: { select: { id: true, user: { select: { name: true } } } },
      },
    });
    const salonId = { in: branches.map((b) => b.id) };
    const scope = {
      salonId,
      workerId: worker || undefined,
      serviceId: service || undefined,
    };
    const today = getTodayIstDateString(),
      week = new Date(Date.parse(today) - 6 * 86400000)
        .toISOString()
        .slice(0, 10);
    const [bookings, prior, items, periods] = await Promise.all([
      this.db.booking.findMany({
        where: { ...scope, bookingDate: { gte: start, lte: end } },
        select: {
          bookingDate: true,
          status: true,
          startTimeLocal: true,
          priceSnapshot: true,
          customerId: true,
          salonId: true,
          serviceNameSnapshot: true,
          worker: { select: { user: { select: { name: true } } } },
          review: { select: { rating: true } },
        },
      }),
      this.db.booking.groupBy({
        by: ['customerId'],
        where: { ...scope, status: 'COMPLETED', bookingDate: { lt: start } },
      }),
      worker || service
        ? []
        : this.db.productOrderItem.findMany({
            where: {
              product: { salonId },
              order: { status: 'CONFIRMED', createdAt: dates },
            },
            select: {
              productNameSnapshot: true,
              quantity: true,
              unitPriceSnapshot: true,
            },
          }),
      Promise.all(
        [
          today,
          week,
          today.slice(0, 7) + '-01',
          today.slice(0, 4) + '-01-01',
        ].map((gte) =>
          this.db.booking.aggregate({
            where: {
              ...scope,
              status: 'COMPLETED',
              bookingDate: { gte, lte: today },
            },
            _sum: { priceSnapshot: true },
          }),
        ),
      ),
    ]);
    const done = bookings.filter((b) => b.status === 'COMPLETED');
    const previous = new Set(prior.map((c) => c.customerId));
    const first = new Map<string, string>();
    for (const b of done) {
      const d = first.get(b.customerId);
      if (!d || b.bookingDate < d) first.set(b.customerId, b.bookingDate);
    }
    const returning = [...first.keys()].filter((c) => previous.has(c)).length;
    const customers = first.size;
    const amount = round(done.reduce((s, b) => s + b.priceSnapshot, 0));
    const reviews = done.flatMap((b) => (b.review ? [b.review.rating] : []));
    const revenue = (b: (typeof done)[number]) => b.priceSnapshot;
    const branch = new Map(
      branches.map((b) => [b.id, b.name + ' / ' + b.city]),
    );
    const counts = group(bookings, (b) => b.status);
    const count = (name: string) =>
      counts.find((c) => c.name === name)?.value ?? 0;
    return {
      workers: branches.flatMap((b) =>
        b.workers.map((w) => ({ id: w.id, name: w.user.name })),
      ),
      services: branches.flatMap((b) => b.services),
      totals: {
        'Service value': amount,
        Appointments: bookings.length,
        Completed: done.length,
        Pending: count('PENDING'),
        Cancelled: count('CANCELLED'),
        Customers: customers,
        New: customers - returning,
        Returning: returning,
        'Retention %': previous.size
          ? round((returning * 100) / previous.size)
          : null,
        'Mean visit': done.length ? round(amount / done.length) : null,
        Rating: reviews.length
          ? round(reviews.reduce((a, b) => a + b, 0) / reviews.length)
          : null,
        'Product orders':
          worker || service
            ? null
            : round(
                items.reduce((s, i) => s + i.quantity * i.unitPriceSnapshot, 0),
              ),
      },
      periods: periods.map((p) => round(p._sum.priceSnapshot ?? 0)),
      charts: {
        'Daily service value': group(done, (b) => b.bookingDate, revenue),
        'Monthly service value': group(
          done,
          (b) => b.bookingDate.slice(0, 7),
          revenue,
        ),
        'Booking status': counts,
        'Service popularity': group(done, (b) => b.serviceNameSnapshot),
        'Product units': group(
          items,
          (i) => i.productNameSnapshot,
          (i) => i.quantity,
        ),
        'New customers by day': group(
          [...first].filter(([c]) => !previous.has(c)),
          (row) => row[1],
        ),
        'Stylist service value': group(
          done,
          (b) => b.worker.user.name,
          revenue,
        ),
        'Peak hours': group(done, (b) => b.startTimeLocal.slice(0, 2) + ':00'),
        'Branch service value': group(
          done,
          (b) => branch.get(b.salonId)!,
          revenue,
        ),
        'Customer mix': customers
          ? [
              { name: 'New', value: customers - returning },
              { name: 'Returning', value: returning },
            ]
          : [],
      },
    };
  }
}
@Module({ controllers: [AnalyticsController] })
export class AnalyticsModule {}
