import { Injectable, Logger, OnModuleDestroy, OnModuleInit } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import Redis from 'ioredis';

/**
 * Redis caching & future rate-limiting/session service.
 * Prepared for Phase 2+ caching (nearby salon geo-queries, availability slots).
 * Gracefully degrades to no-op when REDIS_ENABLED is false.
 */
@Injectable()
export class RedisService implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(RedisService.name);
  private client: Redis | null = null;
  private readonly enabled: boolean;

  constructor(private readonly configService: ConfigService) {
    this.enabled = Boolean(this.configService.get<boolean>('REDIS_ENABLED'));
  }

  async onModuleInit() {
    if (!this.enabled) {
      this.logger.log('Redis caching is disabled (REDIS_ENABLED=false); running in memory-safe pass-through mode.');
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
