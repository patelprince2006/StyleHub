import {
  BadGatewayException,
  Body,
  ConflictException,
  Controller,
  ForbiddenException,
  Get,
  Headers,
  Injectable,
  Module,
  Param,
  Patch,
  Post,
  RawBodyRequest,
  Req,
  ServiceUnavailableException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { createHmac, timingSafeEqual } from 'node:crypto';
import { Request } from 'express';
import { UserRole } from '@stylehub/shared';
import { z } from 'zod';
import { PrismaService } from '../prisma/prisma.service';
import { CurrentUser, RequestUser } from '../common/decorators/current-user.decorator';
import { Roles } from '../common/decorators/roles.decorator';
import { Public } from '../common/decorators/public.decorator';
import { ZodValidationPipe } from '../common/pipes/zod-validation.pipe';
import { awardPurchase } from '../loyalty/loyalty.module';
import { branchRole } from '../salons/operations.controller';

const planSchema = z
  .object({
    name: z.string().trim().min(2).max(64),
    pricePaise: z.number().int().min(100).max(100000000),
    validityDays: z.number().int().min(1).max(730),
    credits: z.number().int().min(1).max(500),
    discountPercent: z.number().int().min(0).max(99),
    services: z.array(z.string().min(1)).min(1).max(100),
  })
  .strict();
const receipt = z.object({
  razorpay_payment_id: z.string().regex(/^pay_[a-zA-Z0-9]+$/),
  razorpay_signature: z.string().length(64),
});
export function validSignature(body: Buffer | string, key: string, signature: string) {
  return (
    typeof signature === 'string' &&
    /^[a-f0-9]{64}$/.test(signature) &&
    timingSafeEqual(createHmac('sha256', key).update(body).digest(), Buffer.from(signature, 'hex'))
  );
}
export function captured(
  payment: Record<string, unknown>,
  order: string,
  id: string,
  amount: number,
) {
  return (
    payment.id === id &&
    payment.order_id === order &&
    payment.status === 'captured' &&
    payment.captured === true &&
    payment.currency === 'INR' &&
    payment.amount === amount &&
    payment.amount_refunded === 0
  );
}

@Injectable()
export class RazorpayService {
  constructor(
    private config: ConfigService,
    private db: PrismaService,
  ) {}
  get key() {
    return this.config.get<string>('RAZORPAY_KEY_ID') || '';
  }
  get secret() {
    return this.config.get<string>('RAZORPAY_KEY_SECRET') || '';
  }
  get webhook() {
    return this.config.get<string>('RAZORPAY_WEBHOOK_SECRET') || '';
  }
  get enabled() {
    return (
      !!(this.secret && this.key && this.webhook) &&
      (this.key.startsWith('rzp_test_') ||
        (this.config.get('NODE_ENV') === 'production' && this.key.startsWith('rzp_live_')))
    );
  }
  async request(path: string, body?: object) {
    if (!this.enabled) throw new ServiceUnavailableException('Razorpay is not configured');
    const response = await fetch('https://api.razorpay.com/v1/' + path, {
      method: body ? 'POST' : 'GET',
      headers: {
        Authorization: 'Basic ' + Buffer.from(this.key + ':' + this.secret).toString('base64'),
        'Content-Type': 'application/json',
      },
      body: body ? JSON.stringify(body) : undefined,
      signal: AbortSignal.timeout(10000),
    });
    if (!response.ok) throw new BadGatewayException('Payment provider unavailable');
    return (await response.json()) as Record<string, unknown>;
  }
  private async settleProducts(gatewayOrderId: string, paymentId: string) {
    const order = await this.db.productOrder.findUnique({
      where: { gatewayOrderId },
      include: { items: { include: { product: { select: { salonId: true } } } } },
    });
    if (!order) return { verified: false };
    if (order.paymentId === paymentId) return { verified: order.status === 'CONFIRMED' };
    const salonId = order.items[0]?.product.salonId;
    const amount = Math.round(order.totalAmount * 100);
    if (
      !salonId ||
      order.items.some((i) => i.product.salonId !== salonId) ||
      !captured(await this.request('payments/' + paymentId), gatewayOrderId, paymentId, amount)
    )
      throw new ConflictException('Unverified payment');
    return this.db.$transaction(async (tx) => {
      const changed = await tx.productOrder.updateMany({
        where: { id: order.id, paymentId: null, status: 'AWAITING_PAYMENT' },
        data: { paymentId, paidAt: new Date(), status: 'CONFIRMED' },
      });
      if (changed.count) {
        await awardPurchase(tx, order.userId, salonId, amount, { orderId: order.id });
        await tx.notification.create({
          data: {
            userId: order.userId,
            salonId,
            type: 'SYSTEM',
            title: 'Order paid',
            message: order.orderCode + ' payment verified.',
          },
        });
      }
      return { verified: !!changed.count };
    });
  }
  async refund(entity: unknown) {
    const refund = z
      .object({
        id: z.string().regex(/^rfnd_[A-Za-z0-9]+$/),
        payment_id: z.string().regex(/^pay_[A-Za-z0-9]+$/),
        amount: z.number().int().positive(),
        currency: z.literal('INR'),
        status: z.literal('processed'),
      })
      .safeParse(entity);
    if (!refund.success) throw new ForbiddenException();
    const { id, payment_id: paymentId, amount } = refund.data;
    return this.db.$transaction(
      async (tx) => {
        if (await tx.paymentRefund.findUnique({ where: { id } })) return { received: true };
        const member = await tx.customerMembership.findUnique({
          where: { paymentId },
          include: { plan: true },
        });
        const order = member ? null : await tx.productOrder.findUnique({ where: { paymentId } });
        if (!member && !order) return { received: false };
        const source = member ? { membershipId: member.id } : { orderId: order!.id };
        const prior = await tx.paymentRefund.aggregate({
          where: source,
          _sum: { amountPaise: true },
        });
        const total = (prior._sum.amountPaise ?? 0) + amount;
        const gross = member ? member.plan.pricePaise : Math.round(order!.totalAmount * 100);
        if (total > gross) throw new ConflictException('Refund exceeds payment');
        await tx.paymentRefund.create({
          data: { id, ...source, amountPaise: amount, processedAt: new Date() },
        });
        // Any refund suspends benefits until reviewed. Physical returns require a separate stock entry.
        if (member)
          await tx.customerMembership.update({
            where: { id: member.id },
            data: { status: total === gross ? 'CANCELLED' : 'SUSPENDED' },
          });
        if (order && total === gross)
          await tx.productOrder.update({ where: { id: order.id }, data: { status: 'REFUNDED' } });
        const grants = await tx.loyaltyTransaction.findMany({ where: { ...source, kind: 'EARN' } });
        for (const grant of grants)
          await tx.loyaltyTransaction.createMany({
            data: [
              { ...source, accountId: grant.accountId, kind: 'REVERSE', points: -grant.points },
            ],
            skipDuplicates: true,
          });
        return { received: true };
      },
      { isolationLevel: 'Serializable' },
    );
  }
  async settle(orderId: string, paymentId: string) {
    if (!/^pay_[a-zA-Z0-9]+$/.test(paymentId) || !/^order_[a-zA-Z0-9]+$/.test(orderId))
      throw new ForbiddenException();
    const member = await this.db.customerMembership.findUnique({
      where: { orderId },
      include: { plan: true },
    });
    if (!member) return this.settleProducts(orderId, paymentId);
    if (member.paymentId === paymentId) return { verified: member.status === 'ACTIVE' };
    const payment = await this.request('payments/' + paymentId);
    if (!captured(payment, orderId, paymentId, member.plan.pricePaise))
      throw new ConflictException('Payment has not been captured for the full amount');
    return this.db.$transaction(
      async (tx) => {
        const now = new Date();
        const prior = await tx.customerMembership.findFirst({
          where: {
            customerId: member.customerId,
            planId: member.planId,
            status: 'ACTIVE',
            expiresAt: { gt: now },
          },
          orderBy: { expiresAt: 'desc' },
        });
        const startsAt = prior?.expiresAt ?? now;
        const result = await tx.customerMembership.updateMany({
          where: { id: member.id, status: 'PENDING_PAYMENT', paymentId: null },
          data: {
            paymentId,
            status: 'ACTIVE',
            paidAt: now,
            startsAt,
            expiresAt: new Date(+startsAt + member.plan.validityDays * 86400000),
            remaining: member.plan.credits,
          },
        });
        if (result.count) {
          await awardPurchase(tx, member.customerId, member.plan.salonId, member.plan.pricePaise, {
            membershipId: member.id,
          });
          await tx.notification.create({
            data: {
              type: 'SYSTEM',
              salonId: member.plan.salonId,
              userId: member.customerId,
              title: 'Membership payment confirmed',
              message: member.plan.name + ' starts ' + startsAt.toISOString().slice(0, 10),
            },
          });
        }
        return { verified: !!result.count };
      },
      { isolationLevel: 'Serializable' },
    );
  }
}
@ApiTags('Memberships')
@ApiBearerAuth('access-token')
@Controller('memberships')
export class MembershipController {
  constructor(
    private db: PrismaService,
    private gateway: RazorpayService,
  ) {}
  @Get('plans/:id')
  @Roles(UserRole.SALON_OWNER, UserRole.CUSTOMER)
  @ApiOperation({
    summary: 'Compare plans or review owned location subscriptions',
  })
  async plans(@Param('id') salonId: string, @CurrentUser() user: RequestUser) {
    const owner = user.role === UserRole.SALON_OWNER;
    if (owner) await branchRole(this.db, salonId, user);
    const plans = await this.db.membershipPlan.findMany({
      where: {
        salonId,
        ...(owner
          ? {}
          : {
              active: true,
              salon: {
                isActive: true,
                verificationStatus: 'APPROVED' as const,
              },
            }),
      },
      include: { services: { select: { id: true, name: true } } },
      orderBy: { pricePaise: 'asc' },
    });
    const members = owner
      ? await this.db.customerMembership.findMany({
          where: { plan: { salonId }, paidAt: { not: null } },
          select: {
            id: true,
            customer: { select: { name: true } },
            plan: { select: { name: true, pricePaise: true } },
            startsAt: true,
            expiresAt: true,
            status: true,
          },
          orderBy: { expiresAt: 'asc' },
        })
      : [];
    return { plans, enabled: this.gateway.enabled, members };
  }
  @Post('plans/:id')
  @Roles(UserRole.SALON_OWNER)
  @ApiOperation({
    summary: 'Publish a fixed term plan with included service credits',
  })
  async create(
    @Param('id') salonId: string,
    @CurrentUser() user: RequestUser,
    @Body(new ZodValidationPipe(planSchema)) input: z.infer<typeof planSchema>,
  ) {
    await branchRole(this.db, salonId, user);
    const { services, ...data } = input;
    if (
      (await this.db.service.count({
        where: { salonId, id: { in: services }, isActive: true },
      })) !== services.length
    )
      throw new ForbiddenException();
    return this.db.membershipPlan.create({
      data: {
        ...data,
        salonId,
        services: { connect: services.map((id) => ({ id })) },
      },
    });
  }
  @Patch('plans/:id')
  @Roles(UserRole.SALON_OWNER)
  @ApiOperation({ summary: 'Enable or disable new purchases' })
  toggle(
    @Param('id') id: string,
    @CurrentUser() user: RequestUser,
    @Body(new ZodValidationPipe(z.object({ active: z.boolean() })))
    body: { active: boolean },
  ) {
    return this.db.membershipPlan.update({
      where: { id, salon: { ownerId: user.id } },
      data: { active: body.active },
    });
  }
  @Get('mine')
  @Roles(UserRole.CUSTOMER)
  @ApiOperation({
    summary: 'My membership terms, credits and qualifying bookings',
  })
  async mine(@CurrentUser() user: RequestUser) {
    const now = new Date();
    const members = await this.db.customerMembership.findMany({
      where: { customerId: user.id },
      select: {
        id: true,
        status: true,
        startsAt: true,
        expiresAt: true,
        remaining: true,
        plan: {
          include: {
            salon: { select: { name: true } },
            services: { select: { id: true } },
          },
        },
      },
      orderBy: { createdAt: 'desc' },
      take: 100,
    });
    const bookings = await this.db.booking.findMany({
      where: {
        customerId: user.id,
        status: 'ACCEPTED',
        redemption: null,
        membershipUsage: null,
        points: { none: { kind: 'REDEEM' } },
      },
      select: {
        id: true,
        serviceId: true,
        serviceNameSnapshot: true,
        startTimeUtc: true,
      },
    });
    return members.map((m) => ({
      ...m,
      status: m.status === 'ACTIVE' && m.expiresAt && m.expiresAt <= now ? 'EXPIRED' : m.status,
      bookings: bookings.filter(
        (b) =>
          m.status === 'ACTIVE' &&
          m.startsAt &&
          m.startsAt <= now &&
          m.expiresAt &&
          now < m.expiresAt &&
          b.startTimeUtc >= m.startsAt &&
          b.startTimeUtc < m.expiresAt &&
          m.plan.services.some((s) => s.id === b.serviceId),
      ),
    }));
  }
  @Post('order/:id')
  @Roles(UserRole.CUSTOMER)
  @ApiOperation({
    summary: 'Create an INR Razorpay order using the stored plan price',
  })
  async order(
    @Param('id') planId: string,
    @CurrentUser() user: RequestUser,
    @Body(new ZodValidationPipe(z.object({ requestId: z.string().uuid() }).strict()))
    input: { requestId: string },
  ) {
    if (!this.gateway.enabled)
      throw new ServiceUnavailableException('Payment configuration required');
    const plan = await this.db.membershipPlan.findFirst({
      where: {
        id: planId,
        active: true,
        salon: { isActive: true, verificationStatus: 'APPROVED' },
      },
    });
    if (!plan) throw new ForbiddenException();
    const member = await this.db.customerMembership.create({
      data: {
        customerId: user.id,
        requestId: input.requestId,
        planId,
        remaining: 0,
      },
    });
    const order = await this.gateway.request('orders', {
      amount: plan.pricePaise,
      currency: 'INR',
      receipt: member.id,
    });
    if (
      typeof order.id !== 'string' ||
      order.amount !== plan.pricePaise ||
      order.currency !== 'INR'
    )
      throw new BadGatewayException();
    await this.db.customerMembership.update({
      where: { id: member.id },
      data: { orderId: order.id },
    });
    return {
      id: member.id,
      order_id: order.id,
      key: this.gateway.key,
      amount: plan.pricePaise,
      currency: 'INR',
    };
  }
  @Post('verify/:id')
  @Roles(UserRole.CUSTOMER)
  @ApiOperation({
    summary: 'Validate signed checkout and confirm captured payment',
  })
  async verify(
    @Param('id') id: string,
    @CurrentUser() user: RequestUser,
    @Body(new ZodValidationPipe(receipt)) input: z.infer<typeof receipt>,
  ) {
    const m = await this.db.customerMembership.findFirst({
      where: { id, customerId: user.id },
    });
    if (
      !this.gateway.enabled ||
      !m?.orderId ||
      !validSignature(
        m.orderId + '|' + input.razorpay_payment_id,
        this.gateway.secret,
        input.razorpay_signature,
      )
    )
      throw new ForbiddenException();
    return this.gateway.settle(m.orderId, input.razorpay_payment_id);
  }
  @Post('products/:id/order')
  @Roles(UserRole.CUSTOMER)
  @ApiOperation({ summary: 'Open or resume checkout for an unpaid branch order' })
  async productOrder(@Param('id') id: string, @CurrentUser() user: RequestUser) {
    if (!this.gateway.enabled)
      throw new ServiceUnavailableException('Payment configuration required');
    const purchase = await this.db.productOrder.findFirst({
      where: { id, userId: user.id, status: 'AWAITING_PAYMENT', paymentId: null },
    });
    if (!purchase) throw new ForbiddenException();
    const amount = Math.round(purchase.totalAmount * 100);
    let order_id = purchase.gatewayOrderId;
    if (!order_id) {
      const order = await this.gateway.request('orders', { amount, currency: 'INR', receipt: id });
      if (
        typeof order.id !== 'string' ||
        !/^order_[A-Za-z0-9]+$/.test(order.id) ||
        order.amount !== amount ||
        order.currency !== 'INR'
      )
        throw new BadGatewayException();
      const changed = await this.db.productOrder.updateMany({
        where: { id, status: 'AWAITING_PAYMENT', gatewayOrderId: null },
        data: { gatewayOrderId: order.id },
      });
      if (!changed.count) throw new ConflictException('Order changed. Refresh orders.');
      order_id = order.id;
    }
    return { id, order_id, key: this.gateway.key, amount, currency: 'INR' };
  }
  @Post('products/:id/verify')
  @Roles(UserRole.CUSTOMER)
  @ApiOperation({ summary: 'Verify product payment against the saved Razorpay order' })
  async productVerify(
    @Param('id') id: string,
    @CurrentUser() user: RequestUser,
    @Body(new ZodValidationPipe(receipt)) input: z.infer<typeof receipt>,
  ) {
    const order = await this.db.productOrder.findFirst({ where: { id, userId: user.id } });
    const gatewayId = order?.gatewayOrderId;
    if (
      !this.gateway.enabled ||
      !gatewayId ||
      !validSignature(
        gatewayId + '|' + input.razorpay_payment_id,
        this.gateway.secret,
        input.razorpay_signature,
      )
    )
      throw new ForbiddenException();
    return this.gateway.settle(gatewayId, input.razorpay_payment_id);
  }
  @Post('products/:id/cancel')
  @Roles(UserRole.CUSTOMER)
  @ApiOperation({ summary: 'Cancel before opening payment and return reserved stock once' })
  async cancel(@Param('id') id: string, @CurrentUser() user: RequestUser) {
    return this.db.$transaction(async (tx) => {
      const changed = await tx.productOrder.updateMany({
        where: {
          id,
          userId: user.id,
          status: 'AWAITING_PAYMENT',
          paymentId: null,
          gatewayOrderId: null,
        },
        data: { status: 'CANCELLED', cancelledAt: new Date() },
      });
      if (!changed.count) throw new ConflictException('Cannot cancel after checkout begins');
      const order = await tx.productOrder.findUniqueOrThrow({
        where: { id },
        include: { items: { orderBy: { productId: 'asc' } } },
      });
      for (const item of order.items) {
        const product = await tx.product.update({
          where: { id: item.productId },
          data: { stock: { increment: item.quantity } },
        });
        if (product.salonId)
          await tx.inventoryTransaction.create({
            data: {
              actorId: user.id,
              reference: 'cancel-' + order.id,
              kind: 'RETURN',
              reason: 'Cancelled before checkout',
              delta: item.quantity,
              salonId: product.salonId,
              productId: product.id,
            },
          });
      }
      return { cancelled: true };
    });
  }
  @Public()
  @Post('webhook')
  @ApiOperation({ summary: 'Signed Razorpay capture and refund events' })
  async webhook(
    @Req() req: RawBodyRequest<Request>,
    @Headers('x-razorpay-signature') signature: string,
  ) {
    if (
      !this.gateway.enabled ||
      !req.rawBody ||
      !validSignature(req.rawBody, this.gateway.webhook, signature)
    )
      throw new ForbiddenException();
    const event = req.body;
    if (event.event === 'payment.captured') {
      const p = event.payload.payment.entity;
      return this.gateway.settle(p.order_id, p.id);
    }
    if (event.event === 'refund.processed') {
      return this.gateway.refund(event.payload?.refund?.entity);
    }
    return { received: true };
  }
  @Post(':id/redeem')
  @Roles(UserRole.CUSTOMER)
  @ApiOperation({
    summary: 'Use a service credit or apply a post-credit discount once',
  })
  async use(
    @Param('id') id: string,
    @CurrentUser() user: RequestUser,
    @Body(new ZodValidationPipe(z.object({ bookingId: z.string().min(1) })))
    input: { bookingId: string },
  ) {
    return this.db.$transaction(
      async (tx) => {
        const now = new Date();
        const m = await tx.customerMembership.findFirst({
          where: {
            id,
            customerId: user.id,
            status: 'ACTIVE',
            startsAt: { lte: now },
            expiresAt: { gt: now },
          },
          include: { plan: { include: { services: true } } },
        });
        if (!m || !m.expiresAt || !m.startsAt) throw new ForbiddenException();
        const b = await tx.booking.findFirst({
          where: {
            id: input.bookingId,
            customerId: user.id,
            salonId: m.plan.salonId,
            serviceId: { in: m.plan.services.map((s) => s.id) },
            status: 'ACCEPTED',
            startTimeUtc: { gte: m.startsAt, lt: m.expiresAt },
            redemption: null,
            membershipUsage: null,
            points: { none: { kind: 'REDEEM' } },
          },
        });
        if (!b) throw new ConflictException('Booking ineligible');
        const credit = m.remaining > 0;
        const discount = credit
          ? b.priceSnapshot
          : Math.round(b.priceSnapshot * m.plan.discountPercent) / 100;
        if (!discount) throw new ConflictException('Credits exhausted');
        if (credit)
          await tx.customerMembership.update({
            where: { id, remaining: { gt: 0 } },
            data: { remaining: { decrement: 1 } },
          });
        await tx.membershipUsage.create({
          data: { bookingId: b.id, membershipId: id, credit, discount },
        });
        return tx.booking.update({
          where: { id: b.id, status: 'ACCEPTED' },
          data: { priceSnapshot: { decrement: discount } },
          select: { priceSnapshot: true },
        });
      },
      { isolationLevel: 'Serializable' },
    );
  }
}
@Module({
  controllers: [MembershipController],
  providers: [RazorpayService],
  exports: [RazorpayService],
})
export class MembershipModule {}
