import { createHmac } from 'node:crypto';
import { validSignature, captured } from './memberships.module';
it('verifies exact bytes and rejects tampering or missing signatures', () => {
  const body = Buffer.from('{"event":"payment.captured"}');
  const signature = createHmac('sha256', 'fixture').update(body).digest('hex');
  expect(validSignature(body, 'fixture', signature)).toBe(true);
  expect(validSignature(Buffer.from(' ' + body), 'fixture', signature)).toBe(
    false,
  );
  expect(validSignature(body, 'fixture', '')).toBe(false);
});
it('rejects partial, authorized, refunded or unrelated payments', () => {
  const payment = {
    id: 'pay_x',
    order_id: 'order_y',
    captured: true,
    currency: 'INR',
    amount: 10000,
    status: 'captured',
    amount_refunded: 0,
  };
  expect(captured(payment, 'order_y', 'pay_x', 10000)).toBe(true);
  for (const patch of [
    { amount: 1 },
    { currency: 'USD' },
    { captured: false },
    { status: 'authorized' },
    { order_id: 'order_z' },
    { amount_refunded: 1 },
  ]) {
    expect(captured({ ...payment, ...patch }, 'order_y', 'pay_x', 10000)).toBe(
      false,
    );
  }
});
