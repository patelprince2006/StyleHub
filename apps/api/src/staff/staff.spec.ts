import { workedMinutes } from './staff.module';
describe('Attendance', () => {
  it('includes shifts crossing midnight', () =>
    expect(
      workedMinutes(
        new Date('2026-12-01T23:30Z'),
        new Date('2026-12-02T00:15Z'),
      ),
    ).toBe(45));
  it('omits open shifts from worked time', () =>
    expect(workedMinutes(new Date(), null)).toBe(0));
});
