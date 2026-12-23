// Build the API first. Only the payment provider is simulated. Roll back all rows.
const assert = require('node:assert/strict');
const { randomUUID, createHmac } = require('node:crypto');
const { PrismaClient } = require('@prisma/client');
const { ConfigService } = require('@nestjs/config');
const { getTodayIstDateString } = require('@stylehub/shared');
const {
  RazorpayService,
  MembershipController,
} = require('../dist/src/memberships/memberships.module');
const { ProductsService } = require('../dist/src/products/products.service');
const { FinanceController } = require('../dist/src/finance/finance.module');
const { balance } = require('../dist/src/loyalty/loyalty.module');
const url = process.env.STYLEHUB_TEST_DATABASE_URL;
assert(
  url && new URL(url).hostname === '127.0.0.1',
  'Set STYLEHUB_TEST_DATABASE_URL to an isolated local PostgreSQL instance',
);
const db = new PrismaClient({ datasourceUrl: url });
const rollback = new Error('test complete');
const seed = randomUUID().replaceAll('-', '');
async function run(tx) {
  const facade = Object.create(tx);
  facade.$transaction = (fn) => (Array.isArray(fn) ? Promise.all(fn) : fn(tx));
  const gateway = new RazorpayService(
    new ConfigService({
      RAZORPAY_KEY_ID: 'rzp_test_local',
      RAZORPAY_KEY_SECRET: seed,
      RAZORPAY_WEBHOOK_SECRET: seed,
    }),
    facade,
  );
  const checkout = new MembershipController(facade, gateway);
  const shop = new ProductsService(facade, gateway);
  const finance = new FinanceController(facade);
  const user = async (role) =>
    tx.user.create({
      data: {
        email: seed + role + '@example.invalid',
        role,
        name: 'Test',
        passwordHash: 'disabled',
      },
    });
  const owner = await user('SALON_OWNER'),
    customer = await user('CUSTOMER');
  const { id: salonId } = await tx.salon.create({
    data: {
      ownerId: owner.id,
      name: 'Test',
      email: owner.email,
      phone: '0000000000',
      description: '',
      category: 'Hair',
      address: 'Test',
      city: 'Delhi',
      state: 'Delhi',
      postalCode: '110001',
      verificationStatus: 'APPROVED',
    },
  });
  await tx.loyaltyProgram.create({
    data: {
      salonId,
      spend: 100,
      earn: 10,
      firstBonus: 0,
      redeem: 100,
      discount: 10,
      expiryDays: 30,
    },
  });
  const product = await tx.product.create({
    data: {
      salonId,
      name: 'Shampoo',
      brand: 'Salon',
      category: 'Hair',
      description: '',
      image: '',
      price: 250,
      stock: 10,
    },
  });
  const buy = () => shop.buyNow(customer.id, { productId: product.id, quantity: 2 });
  const first = await buy();
  await assert.rejects(checkout.cancel(first.id, owner));
  await checkout.cancel(first.id, customer);
  await assert.rejects(checkout.cancel(first.id, customer));
  assert.equal((await tx.product.findUnique({ where: { id: product.id } })).stock, 10);
  const order = await buy();
  const gatewayOrder = 'order_' + seed;
  const payment = 'pay_' + seed;
  gateway.request = async (path, body) =>
    path === 'orders'
      ? { ...body, id: gatewayOrder }
      : {
          id: payment,
          order_id: gatewayOrder,
          status: 'captured',
          amount: 50000,
          currency: 'INR',
          amount_refunded: 0,
          captured: true,
        };
  await assert.rejects(checkout.productOrder(order.id, owner));
  await checkout.productOrder(order.id, customer);
  await assert.rejects(checkout.cancel(order.id, customer));
  const proof = {
    razorpay_payment_id: payment,
    razorpay_signature: createHmac('sha256', seed)
      .update(gatewayOrder + '|' + payment)
      .digest('hex'),
  };
  await assert.rejects(
    checkout.productVerify(order.id, customer, { ...proof, razorpay_signature: '0'.repeat(64) }),
  );
  await checkout.productVerify(order.id, customer, proof);
  await gateway.settle(gatewayOrder, payment);
  const today = getTodayIstDateString();
  const report = () => finance.report(salonId, owner, today, today);
  const points = async () =>
    balance(
      await tx.loyaltyTransaction.findMany({
        where: { account: { salonId } },
        orderBy: { createdAt: 'asc' },
      }),
    ).available;
  assert.equal(await points(), 50);
  assert.equal((await report()).netVerified, 500);
  const refund = {
    id: 'rfnd_' + seed,
    payment_id: payment,
    amount: 20000,
    status: 'processed',
    currency: 'INR',
  };
  await gateway.refund(refund);
  await gateway.refund(refund);
  assert.equal(await points(), 0);
  assert.equal((await report()).netVerified, 300);
  await gateway.refund({ ...refund, id: refund.id + 'x', amount: 30000 });
  assert.equal((await report()).estimated, 0);
  assert.equal((await report()).monthly[0].result, 0);
  assert.equal((await report()).gross, 500);
  const plan = await tx.membershipPlan.create({
    data: {
      salonId,
      name: 'Monthly',
      pricePaise: 50000,
      validityDays: 30,
      credits: 2,
      discountPercent: 10,
    },
  });
  const term = await tx.customerMembership.create({
    data: {
      customerId: customer.id,
      planId: plan.id,
      requestId: randomUUID(),
      remaining: 0,
      orderId: gatewayOrder + 'M',
    },
  });
  gateway.request = async () => ({
    id: payment + 'M',
    order_id: term.orderId,
    status: 'captured',
    amount: 50000,
    currency: 'INR',
    amount_refunded: 0,
    captured: true,
  });
  await gateway.settle(term.orderId, payment + 'M');
  await gateway.settle(term.orderId, payment + 'M');
  assert.equal((await tx.customerMembership.findUnique({ where: { id: term.id } })).remaining, 2);
  assert.equal(await points(), 50);
  assert.equal((await report()).netVerified, 500);
  await gateway.refund({
    ...refund,
    id: refund.id + 'M',
    payment_id: payment + 'M',
    amount: 50000,
  });
  assert.equal((await report()).netVerified, 0);
  assert.equal(await points(), 0);
  throw rollback;
}
db.$transaction(run, { timeout: 30000 })
  .catch((e) => {
    if (e !== rollback) throw e;
    console.log(
      'PASS product cancellation, capture, replay, membership credits, refunds, rewards and financial reconciliation. Rolled back.',
    );
  })
  .finally(() => db.$disconnect());
