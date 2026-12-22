import { deduct } from './stock';
it('enforces sale quantity and activity in the atomic SQL update', async () => {
  const updateMany = jest.fn().mockResolvedValue({ count: 0 });
  await expect(
    deduct(
      { product: { updateMany } } as never,
      'p',
      2,
      'u',
      'order',
      'SALE',
      's',
    ),
  ).rejects.toThrow('insufficient stock');
  expect(updateMany.mock.calls[0][0].where).toEqual({
    id: 'p',
    salonId: 's',
    stock: { gte: 2 },
    isActive: true,
  });
});
