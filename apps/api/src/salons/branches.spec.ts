import { SalonsService } from './salons.service';

describe('owner branches', () => {
  const tx = {
    $queryRaw: jest.fn().mockResolvedValue([{salonId:"a",total:42}]),
    salon: { findMany: jest.fn() },
    booking: { groupBy: jest.fn() },
    product: { groupBy: jest.fn() },
  };
  const service = new SalonsService({
    $transaction: (run: (client: typeof tx) => unknown) => run(tx),
  } as never, {} as never);

  beforeEach(() => jest.clearAllMocks());

  it('scopes aggregates to owned locations and keeps empty branches', async () => {
    tx.salon.findMany.mockResolvedValue([{ id: 'a' }, { id: 'b' }]);
    tx.booking.groupBy.mockResolvedValue([{ salonId: 'b', _sum: { priceSnapshot: 123.5 } }]);
    tx.product.groupBy.mockResolvedValue([{ salonId: 'a', _sum: { stock: 8 } }]);
    expect(await service.branches('owner')).toEqual([
      { id: 'a', orderValue: 42, completedValue: 0, stock: 8 },
      { id: 'b', orderValue: 0, completedValue: 123.5, stock: 0 },
    ]);
    expect(tx.salon.findMany.mock.calls[0][0].where).toEqual({ ownerId: 'owner' });
    const salonId = { in: ['a', 'b'] };
    expect(tx.booking.groupBy.mock.calls[0][0].where).toEqual({ salonId, status: 'COMPLETED' });
    expect(tx.product.groupBy.mock.calls[0][0].where).toEqual({ salonId });
  });

  it('skips aggregate queries for new owners', async () => {
    tx.salon.findMany.mockResolvedValue([]);
    expect(await service.branches('new')).toEqual([]);
    expect(tx.booking.groupBy).not.toHaveBeenCalled();
    expect(tx.product.groupBy).not.toHaveBeenCalled();
  });
});
