import { Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { NestFactory } from '@nestjs/core';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import cookieParser from 'cookie-parser';
import type { Express } from 'express';
import helmet from 'helmet';
import { AppModule } from './app.module';

async function bootstrap() {
  const app = await NestFactory.create(AppModule, { rawBody: true });
  const configService = app.get(ConfigService);
  const logger = new Logger('Bootstrap');

  app.setGlobalPrefix('api');
  app.use(
    (
      req: import('express').Request,
      res: import('express').Response,
      next: import('express').NextFunction,
    ) => {
      const start = Date.now();
      res.on('finish', () => {
        const duration = Date.now() - start;
        if (duration > 1000 || res.statusCode >= 500)
          logger.warn(
            JSON.stringify({
              method: req.method,
              route: req.route?.path,
              status: res.statusCode,
              durationMs: duration,
            }),
          );
      });
      next();
    },
  );
  app.use(helmet());
  app.use(cookieParser());

  const server: Express = app.getHttpAdapter().getInstance();
  server.get('/', (req, res, next) => {
    if (req.hostname === 'stylehub-9cun.onrender.com') {
      res.redirect(302, 'https://stylehub-web-jy1o.onrender.com/');
      return;
    }
    next();
  });

  const corsOrigin = configService.get<string>('CORS_ORIGIN') || 'http://localhost:3000';
  app.enableCors({
    origin: corsOrigin.split(',').map((o) => o.trim()),
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization'],
  });

  const swaggerConfig = new DocumentBuilder()
    .setTitle('StyleHub Smart Salon Platform API')
    .setDescription(
      'Phase 5 branch operations, attendance, queue, memberships, loyalty and scheduling. REST & Socket.IO API for Authentication, RBAC, Geolocation Salon Discovery, Services, Availability (Asia/Kolkata), Appointment Bookings, Reviews, Favorites, and Real-Time Notifications.',
    )
    .setVersion('5.0.0')
    .addBearerAuth(
      {
        type: 'http',
        scheme: 'bearer',
        bearerFormat: 'JWT',
        description: 'Enter JWT Access Token',
      },
      'access-token',
    )
    .build();

  const document = SwaggerModule.createDocument(app, swaggerConfig);
  SwaggerModule.setup('api/docs', app, document, {
    swaggerOptions: { persistAuthorization: true },
  });

  const port = configService.get<number>('PORT') || 4000;
  if (process.env.BIND_HOST) await app.listen(port, process.env.BIND_HOST);
  else await app.listen(port);
  logger.log(`StyleHub API running on http://localhost:${port}/api`);
  logger.log(`Swagger Docs available at http://localhost:${port}/api/docs`);
}

bootstrap();
