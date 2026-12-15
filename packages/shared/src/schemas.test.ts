import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { publicRegisterSchema, createSalonSchema, UserRole, DayOfWeek } from './index';

describe('Shared Zod Schemas', () => {
  it('allows CUSTOMER and SALON_OWNER registration and blocks ADMIN/WORKER', () => {
    const valid = publicRegisterSchema.safeParse({
      name: 'Aria Vance',
      email: 'aria@example.com',
      phone: '+1 555 234 5678',
      password: 'Password123',
      confirmPassword: 'Password123',
      role: UserRole.CUSTOMER,
      acceptTerms: true,
    });
    assert.equal(valid.success, true);

    const adminAttempt = publicRegisterSchema.safeParse({
      name: 'Mallory Admin',
      email: 'mallory@example.com',
      phone: '+1 555 234 5678',
      password: 'Password123',
      confirmPassword: 'Password123',
      role: UserRole.ADMIN,
      acceptTerms: true,
    });
    assert.equal(adminAttempt.success, false);
  });

  it('rejects mismatched passwords', () => {
    const mismatch = publicRegisterSchema.safeParse({
      name: 'Aria Vance',
      email: 'aria@example.com',
      phone: '+1 555 234 5678',
      password: 'Password123',
      confirmPassword: 'Password456',
      role: UserRole.SALON_OWNER,
      acceptTerms: true,
    });
    assert.equal(mismatch.success, false);
  });

  it('validates salon working hours ordering', () => {
    const invalidHours = createSalonSchema.safeParse({
      name: 'Atelier Lumiere',
      email: 'hello@lumiere.salon',
      phone: '+1 555 987 6543',
      description: 'An editorial luxury hair and styling salon in downtown Manhattan.',
      category: 'Hair & Styling Studio',
      address: '420 Mercer Street',
      city: 'New York',
      state: 'NY',
      postalCode: '10013',
      workingHours: [
        {
          dayOfWeek: DayOfWeek.MONDAY,
          openingTime: '18:00',
          closingTime: '09:00',
          isClosed: false,
        },
      ],
    });
    assert.equal(invalidHours.success, false);
  });
});
