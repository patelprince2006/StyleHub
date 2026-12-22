import { range, round } from './finance.module';
it('includes the last India date and rejects reversed ranges', () => {
  const period = range('2026-12-01', '2026-12-02');
  expect(period.lt.toISOString()).toBe('2026-12-02T18:30:00.000Z');
  expect(() => range('2026-01-02', '2026-01-01')).toThrow();
  expect(round(0.1 + 0.2)).toBe(0.3);
});
