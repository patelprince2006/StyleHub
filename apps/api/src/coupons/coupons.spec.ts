import { discount } from './coupons.module';
it('enforces minimum, caps and paise rounding', () => {
  const terms = { minimum: 50, maximum: 100, percent: true, value: 25 };
  expect(discount(49.99, terms)).toBe(0);
  expect(discount(125.5, terms)).toBe(31.38);
  expect(discount(900, terms)).toBe(100);
  expect(discount(70, { ...terms, percent: false, value: 200 })).toBe(70);
});
