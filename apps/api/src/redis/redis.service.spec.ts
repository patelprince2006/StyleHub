import { ServiceUnavailableException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { RedisService } from './redis.service';

const mockEval = jest.fn();
jest.mock('ioredis', () =>
  jest.fn().mockImplementation(() => ({
    status: 'ready',
    connect: jest.fn(),
    on: jest.fn(),
    quit: jest.fn(),
    eval: mockEval,
  })),
);

it('fails closed when shared counters are unavailable', async () => {
  const storage = new RedisService(new ConfigService({ REDIS_ENABLED: true }));
  const increment = () => storage.increment('key', 60000, 5, 30000, 'default');
  await expect(increment()).rejects.toBeInstanceOf(ServiceUnavailableException);
  await storage.onModuleInit();
  mockEval.mockRejectedValueOnce(new Error('disconnected'));
  await expect(increment()).rejects.toBeInstanceOf(ServiceUnavailableException);
  mockEval.mockResolvedValueOnce([1, -1]);
  await expect(increment()).rejects.toBeInstanceOf(ServiceUnavailableException);
  await storage.onModuleDestroy();
});

it('namespaces counters and converts millisecond Redis TTLs to Nest retry seconds', async () => {
  const storage = new RedisService(new ConfigService({ REDIS_ENABLED: true }));
  await storage.onModuleInit();
  mockEval.mockResolvedValueOnce([5, 26001]).mockResolvedValueOnce([6, 29999]);
  const increment = () => storage.increment('key', 60000, 5, 30000, 'default');
  expect(await increment()).toEqual({
    totalHits: 5,
    isBlocked: false,
    timeToExpire: 27,
    timeToBlockExpire: 0,
  });
  expect(await increment()).toEqual({
    totalHits: 6,
    isBlocked: true,
    timeToExpire: 30,
    timeToBlockExpire: 30,
  });
  expect(mockEval).toHaveBeenCalledWith(
    expect.any(String),
    1,
    'stylehub:throttle:default:key',
    60000,
    5,
    30000,
  );
  await storage.onModuleDestroy();
});
