import {
  Injectable,
  Logger,
  OnModuleDestroy,
  OnModuleInit,
  ServiceUnavailableException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type { ThrottlerStorage } from '@nestjs/throttler';
import Redis from 'ioredis';

// Atomic fixed window. Only the first excess request starts the block timer.
const INCREMENT = `
  local hits = redis.call('INCR', KEYS[1])
  if hits == 1 then redis.call('PEXPIRE', KEYS[1], ARGV[1]) end
  if hits == tonumber(ARGV[2]) + 1 then redis.call('PEXPIRE', KEYS[1], ARGV[3]) end
  return {hits, redis.call('PTTL', KEYS[1])}
`;

@Injectable()
export class RedisService implements OnModuleInit, OnModuleDestroy, ThrottlerStorage {
  private readonly logger = new Logger(RedisService.name);
  private client: Redis | null = null;
  private readonly enabled: boolean;

  constructor(private readonly configService: ConfigService) {
    this.enabled = this.configService.get<boolean>('REDIS_ENABLED') === true;
  }

  async onModuleInit() {
    if (!this.enabled) {
      this.logger.log(
        'Redis caching is disabled (REDIS_ENABLED=false); running in memory-safe pass-through mode.',
      );
      return;
    }

    const redisUrl = this.configService.get<string>('REDIS_URL') ?? 'redis://localhost:6379';
    this.client = new Redis(redisUrl, {
      maxRetriesPerRequest: 2,
      lazyConnect: true,
    });

    this.client.on('error', (err) => {
      this.logger.warn(`Redis connection warning: ${err.message}`);
    });

    try {
      await this.client.connect();
      this.logger.log('Connected to Redis cache layer');
    } catch (error) {
      this.logger.warn(
        `Could not connect to Redis at startup: ${error instanceof Error ? error.message : String(error)}`,
      );
    }
  }

  async onModuleDestroy() {
    if (this.client) {
      await this.client.quit();
    }
  }

  isReady(): boolean {
    return Boolean(this.client && this.client.status === 'ready');
  }

  async increment(key: string, ttl: number, limit: number, blockDuration: number, name: string) {
    if (!this.client || !this.isReady()) {
      throw new ServiceUnavailableException('Rate limit storage unavailable');
    }
    try {
      const [totalHits, remaining] = (await this.client.eval(
        INCREMENT,
        1,
        `stylehub:throttle:${name}:${key}`,
        ttl,
        limit,
        blockDuration,
      )) as [number, number];
      if (!Number.isSafeInteger(totalHits) || totalHits < 1 ||
          !Number.isSafeInteger(remaining) || remaining < 0) {
        throw new Error('Unexpected rate limit counter');
      }
      const isBlocked = totalHits > limit;
      const timeToExpire = Math.ceil(remaining / 1000);
      return {
        totalHits,
        timeToExpire,
        isBlocked,
        timeToBlockExpire: isBlocked ? timeToExpire : 0,
      };
    } catch {
      throw new ServiceUnavailableException('Rate limit storage unavailable');
    }
  }

  async get<T>(key: string): Promise<T | null> {
    if (!this.isReady() || !this.client) return null;
    const raw = await this.client.get(key);
    return raw ? (JSON.parse(raw) as T) : null;
  }

  async set(key: string, value: unknown, ttlSeconds = 300): Promise<void> {
    if (!this.isReady() || !this.client) return;
    await this.client.set(key, JSON.stringify(value), 'EX', ttlSeconds);
  }

  async del(key: string): Promise<void> {
    if (!this.isReady() || !this.client) return;
    await this.client.del(key);
  }
}
