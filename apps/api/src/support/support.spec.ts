import { scope } from './support.module';
import { UserRole } from '@stylehub/shared';
it('scopes support to customers and owned locations', () => {
  const user = { id: 'u', email: '', name: '', role: UserRole.CUSTOMER };
  expect(scope(user, 's')).toEqual({ customerId: 'u' });
  expect(scope({ ...user, role: UserRole.SALON_OWNER }, 's')).toEqual({
    salon: { ownerId: 'u' },
    salonId: 's',
  });
  expect(() => scope({ ...user, role: UserRole.WORKER })).toThrow();
});
