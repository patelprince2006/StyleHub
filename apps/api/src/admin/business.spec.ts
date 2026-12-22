import { AdminService } from './admin.service';
it('records the campaign actor in the same transaction', async () => {
  const create = jest.fn();
  const db = {
    $transaction: async (fn: Function) =>
      fn({
        coupon: { update: async () => ({ code: 'VIP', salonId: 'loc' }) },
        adminActivity: { create },
      }),
  };
  await new AdminService(db as never).disableCampaign('coupon', 'actor');
  expect(create).toHaveBeenCalledWith({
    data: {
      action: 'CAMPAIGN_DISABLED',
      adminId: 'actor',
      description: 'Disabled VIP at location loc',
    },
  });
});
