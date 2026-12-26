import { ConfigService } from '@nestjs/config';
import { Controller, Get } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { Public } from './common/decorators/public.decorator';
import { PrismaService } from './prisma/prisma.service';
import { RedisService } from './redis/redis.service';

@ApiTags('Health')
@Controller()
export class HealthController {
  constructor(
    private readonly prisma: PrismaService,
    private readonly redis: RedisService,
    private readonly config: ConfigService,
  ) {}

  @Public()
  @Get()
  @ApiOperation({ summary: 'StyleHub API entry point' })
  index() {
    return {
      data: {
        service: 'stylehub-api',
        health: '/api/health',
        ...(this.config.get('SWAGGER_ENABLED') === true && { docs: '/api/docs' }),
      },
    };
  }

  @Public()
  @Get('health')
  @ApiOperation({ summary: 'API, PostgreSQL, and Redis readiness health check' })
  async check() {
    let dbStatus = 'disconnected';
    try {
      await this.prisma.$queryRaw`SELECT 1`;
      dbStatus = 'connected';
    } catch {
      dbStatus = 'unavailable';
    }

    return {
      data: {
        status: dbStatus === 'connected' ? 'ok' : 'degraded',
        service: 'stylehub-api',
        database: dbStatus,
        redis: this.redis.isReady() ? 'connected' : 'standby',
      },
    };
  }
}
