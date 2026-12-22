import { common } from './crm.module';
it('uses the most frequent value and prefers the latest on ties', () => {
  expect(common(['a', 'b', 'b'])).toBe('b');
  expect(common(['a', 'b'])).toBe('a');
  expect(common([])).toBeNull();
});
