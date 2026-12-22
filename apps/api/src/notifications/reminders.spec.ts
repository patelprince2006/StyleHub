import { RemindersService } from './reminders.service';
it('uses stable event keys and emits only newly persisted notifications', async () => {
  const empty = { findMany: async () => [] };
  const emitted = jest.fn();
  const insert = jest
    .fn()
    .mockResolvedValueOnce([{ userId: 'u' }])
    .mockResolvedValueOnce([]);
  const db = {
    customerMembership: empty,
    loyaltyAccount: empty,
    inventoryBatch: empty,
    booking: {
      findMany: async () => [
        { id: 'b', customerId: 'u', startTimeUtc: new Date(10000) },
      ],
    },
    notification: { createManyAndReturn: insert },
  };
  const job = new RemindersService(
    db as never,
    {} as never,
    { emitToUser: emitted } as never,
  );
  await job.collect(new Date(0));
  await job.collect(new Date(1));
  expect(insert.mock.calls[0][0].skipDuplicates).toBe(true);
  expect(insert.mock.calls[0][0].data[0].eventKey).toEqual(
    insert.mock.calls[1][0].data[0].eventKey,
  );
  expect(emitted).toHaveBeenCalledTimes(1);
});
