import { describe, it } from 'node:test';
import assert from 'node:assert/strict';

describe('StyleHub Web Smoke Checks', () => {
  it('verifies role-to-dashboard route mapping', () => {
    const mapRole = (role) => {
      switch (role) {
        case 'ADMIN':
          return '/dashboard/admin';
        case 'SALON_OWNER':
          return '/dashboard/owner';
        case 'WORKER':
          return '/dashboard/worker';
        default:
          return '/dashboard/customer';
      }
    };

    assert.equal(mapRole('CUSTOMER'), '/dashboard/customer');
    assert.equal(mapRole('SALON_OWNER'), '/dashboard/owner');
    assert.equal(mapRole('WORKER'), '/dashboard/worker');
    assert.equal(mapRole('ADMIN'), '/dashboard/admin');
  });
});
