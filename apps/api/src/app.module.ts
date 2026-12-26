import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { APP_FILTER, APP_GUARD, APP_INTERCEPTOR } from '@nestjs/core';
import { ThrottlerGuard, ThrottlerModule } from '@nestjs/throttler';
import { AdminModule } from './admin/admin.module';
import { AiModule } from './ai/ai.module';
import { AuthModule } from './auth/auth.module';
import { AvailabilityModule } from './availability/availability.module';
import { BookingsModule } from './bookings/bookings.module';
import { AllExceptionsFilter } from './common/filters/http-exception.filter';
import { JwtAuthGuard } from './common/guards/jwt-auth.guard';
import { RolesGuard } from './common/guards/roles.guard';
import { TransformInterceptor } from './common/interceptors/transform.interceptor';
import { validateEnv } from './config/env.config';
import { ContactController } from './contact/contact.controller';
import { FavoritesModule } from './favorites/favorites.module';
import { HealthController } from './health.controller';
import { MailModule } from './mail/mail.module';
import { NotificationsModule } from './notifications/notifications.module';
import { PrismaModule } from './prisma/prisma.module';
import { ProductsModule } from './products/products.module';
import { RedisService } from './redis/redis.service';
import { RedisModule } from './redis/redis.module';
import { ReviewsModule } from './reviews/reviews.module';
import { SalonsModule } from './salons/salons.module';
import { ServicesModule } from './services/services.module';
import { UploadsModule } from './uploads/uploads.module';
import { UsersModule } from './users/users.module';
import { SupportModule } from './support/support.module';
import { AnalyticsModule } from './analytics/analytics.module';
import { FinanceModule } from './finance/finance.module';
import { CrmModule } from './crm/crm.module';
import { PortfolioModule } from './portfolios/portfolios.module';
import { CouponsModule } from './coupons/coupons.module';
import { MembershipModule } from './memberships/memberships.module';
import { LoyaltyModule } from './loyalty/loyalty.module';
import { QueueModule } from './queue/queue.module';
import { StaffModule } from './staff/staff.module';
import { WorkersModule } from './workers/workers.module';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      envFilePath: ['.env', '../../.env'],
      validate: validateEnv,
    }),
    ThrottlerModule.forRootAsync({
      imports: [RedisModule],
      inject: [ConfigService, RedisService],
      useFactory: (config: ConfigService, redis: RedisService) => ({
        throttlers: [{ ttl: 60_000, limit: config.get('NODE_ENV') === 'test' ? 1000 : 120 }],
        // Let RedisModule alone own connection startup and shutdown.
        storage: config.get('REDIS_ENABLED') === true
          ? { increment: redis.increment.bind(redis) }
          : undefined,
      }),
    }),
    PrismaModule,
    RedisModule,
    MailModule,
    NotificationsModule,
    AvailabilityModule,
    AuthModule,
    UsersModule,
    SalonsModule,
    WorkersModule,
    SupportModule,
    AnalyticsModule,
    FinanceModule,
    CrmModule,
    PortfolioModule,
    CouponsModule,
    MembershipModule,
    LoyaltyModule,
    QueueModule,
    StaffModule,
    ServicesModule,
    BookingsModule,
    ReviewsModule,
    FavoritesModule,
    AdminModule,
    UploadsModule,
    ProductsModule,
    AiModule,
  ],
  controllers: [HealthController, ContactController],
  providers: [
    {
      provide: APP_GUARD,
      useClass: ThrottlerGuard,
    },
    {
      provide: APP_GUARD,
      useClass: JwtAuthGuard,
    },
    {
      provide: APP_GUARD,
      useClass: RolesGuard,
    },
    {
      provide: APP_FILTER,
      useClass: AllExceptionsFilter,
    },
    {
      provide: APP_INTERCEPTOR,
      useClass: TransformInterceptor,
    },
  ],
})
export class AppModule {}
