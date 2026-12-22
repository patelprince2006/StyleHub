import { plan, nextStart } from './plan';
describe('walk-in scheduling', () => {
  it('respects appointment windows, breaks and closing', () => {
    const lane = {
      id: 'a',
      start: 10,
      end: 120,
      blocked: [
        [60, 70],
        [15, 45],
      ] as [number, number][],
    };
    expect(nextStart(lane, 0, 20)).toBe(70);
    expect(nextStart(lane, 0, 55)).toBeNull();
    expect(nextStart(lane, 0, 5)).toBe(10);
  });
  it('uses parallel staff and buffers, including remaining service time', () => {
    const lanes = [
      { id: 'a', start: 0, end: 100, blocked: [[0, 12]] as [number, number][] },
      { id: 'b', start: 0, end: 100, blocked: [] },
    ];
    const jobs = ['x', 'y', 'z'].map((id) => ({
      id,
      duration: 20,
      workers: ['a', 'b'],
    }));
    expect(plan(lanes, jobs, 0, 5).map((x) => x.wait)).toEqual([0, 12, 25]);
  });
});
