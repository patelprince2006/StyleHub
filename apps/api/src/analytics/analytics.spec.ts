import { group } from './analytics.module';
it('sorts, aggregates and preserves empty results', () => {
  expect(group([], String)).toEqual([]);
  expect(group(['b', 'a', 'a'], (v) => v)).toEqual([
    { name: 'a', value: 2 },
    { name: 'b', value: 1 },
  ]);
});
