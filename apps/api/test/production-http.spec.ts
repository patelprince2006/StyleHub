import { INestApplication } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { APP_GUARD } from '@nestjs/core';
import { Test } from '@nestjs/testing';
import { ThrottlerGuard, ThrottlerModule } from '@nestjs/throttler';
import request from 'supertest';
import { AuthController } from '../src/auth/auth.controller';
import { AuthService } from '../src/auth/auth.service';
import { validateEnv } from '../src/config/env.config';
import { ContactController } from '../src/contact/contact.controller';
import { configureHttp } from '../src/main';
import { PrismaService } from '../src/prisma/prisma.service';
import { UploadsController } from '../src/uploads/uploads.controller';
import { UploadsService } from '../src/uploads/uploads.service';

jest.mock('../src/app.module', () => ({}));

async function createApp(overrides: Record<string, string> = {}) {
  const env = validateEnv({
    NODE_ENV: 'production',
    JWT_ACCESS_SECRET: 'a'.repeat(32),
    JWT_REFRESH_SECRET: 'r'.repeat(32),
    AI_SERVICE_API_KEY: 'test-key',
    DATABASE_URL: 'postgresql://localhost/test',
    ...overrides,
  });
  const mod = await Test.createTestingModule({
    imports: [ThrottlerModule.forRoot([{ ttl: 60000, limit: 120 }])],
    controllers: [AuthController, ContactController, UploadsController],
    providers: [
      { provide: ConfigService, useValue: new ConfigService(env) },
      { provide: APP_GUARD, useClass: ThrottlerGuard },
      { provide: PrismaService, useValue: {} },
      { provide: AuthService, useValue: { refresh: () => ({}) } },
      { provide: UploadsService, useValue: { uploadImage: () => ({}) } },
    ],
  }).compile();
  const app = mod.createNestApplication();
  configureHttp(app);
  await app.init();
  return app;
}

describe('HTTP production settings', () => {
  let app: INestApplication;
  afterEach(async () => {
    await app?.close();
  });

  it('trusts one proxy, leaves /api alone and registers no docs by default', async () => {
    app = await createApp({ WEB_APP_URL: 'https://web.example.org/' });
    expect(app.getHttpAdapter().getInstance().get('trust proxy')).toBe(1);
    const http = request(app.getHttpServer());
    await http.get('/').expect(302).expect('Location', 'https://web.example.org/');
    for (const path of ['/api/docs', '/api/docs-json', '/api/docs-yaml']) {
      await http.get(path).expect(404);
    }
    await http.post('/api/contact').send({}).expect(400);
  });

  it.each(['development', 'production'])('serves docs when enabled in %s', async (NODE_ENV) => {
    app = await createApp({
      NODE_ENV,
      SWAGGER_ENABLED: String(NODE_ENV === 'production'),
      WEB_APP_URL: '',
    });
    await request(app.getHttpServer()).get('/api/docs-json').expect(200);
    if (NODE_ENV === 'development')
      expect(app.getHttpAdapter().getInstance().get('trust proxy')).toBe(false);
  });

  it('enforces separate per-route and per-IP limits', async () => {
    app = await createApp();
    const http = request(app.getHttpServer());
    const limits = {
      'auth/login': 10,
      'auth/register': 5,
      'auth/refresh': 30,
      contact: 5,
      'uploads/image': 15,
    };
    for (const [route, limit] of Object.entries(limits)) {
      const send = (ip: string) =>
        http
          .post('/api/' + route)
          .set('X-Forwarded-For', ip)
          .send({});
      for (let n = 0; n < limit; n++) {
        const res = await send('192.0.2.1');
        expect(res.headers['x-ratelimit-limit']).toBe(String(limit));
        expect(res.status).toBeLessThan(429);
      }
      await send('192.0.2.1').expect(429);
      expect((await send('192.0.2.2')).status).toBeLessThan(429);
    }
  }, 20000);

  it('rejects public folders on the private upload path', async () => {
    app = await createApp();
    const http = request(app.getHttpServer());
    await http.post('/api/uploads/private/avatars').expect(400);
    await http.post('/api/uploads/private/support-evidence').expect(201);
  });
});
