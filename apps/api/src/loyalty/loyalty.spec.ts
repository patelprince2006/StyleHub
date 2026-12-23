import { balance } from './loyalty.module';
const earn = {
  kind: 'EARN' as const,
  points: 100,
  createdAt: new Date(0),
  expiresAt: new Date(100),
  bookingId: 'a',
};
const used = {
  ...earn,
  kind: 'REDEEM' as const,
  points: -30,
  createdAt: new Date(50),
  bookingId: 'b',
};
it('expires unused points at the boundary', () => {
  expect(balance([earn, used], new Date(99)).available).toBe(70);
  expect(balance([earn, used], new Date(100)).available).toBe(0);
});
it('restores cancelled redemptions without extending expiry', () => {
  const rows = [earn, used, { ...used, kind: 'REFUND' as const, points: 30 }];
  expect(balance(rows, new Date(90)).available).toBe(100);
  expect(balance(rows, new Date(101)).available).toBe(0);
});

it('reverses only the refunded purchase and offsets points already used', () => {
  const purchase = { ...earn, bookingId: null, orderId: 'order' };
  const reversal = { ...purchase, kind: 'REVERSE' as const, points: -100 };
  const rows = [purchase, used, reversal];
  expect(balance(rows, new Date(80)).available).toBe(0);
  expect(balance([...rows, { ...earn, createdAt: new Date(75) }], new Date(80))).toMatchObject({
    available: 70,
    earned: 100,
    redeemed: 30,
  });
});
