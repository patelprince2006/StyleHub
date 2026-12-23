import { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { DayOfWeek, UserRole as PrismaUserRole, VerificationStatus } from '@prisma/client';
import cookieParser from 'cookie-parser';
import request from 'supertest';

// Ensure test env vars exist before AppModule loads ConfigModule
process.env.NODE_ENV = 'test';
process.env.DATABASE_URL = 'postgresql://test:test@localhost:5432/test_db';
process.env.JWT_ACCESS_SECRET = 'integration-test-access-secret-min-32-chars';
process.env.JWT_REFRESH_SECRET = 'integration-test-refresh-secret-min-32-chars';
process.env.REDIS_ENABLED = 'false';

import { AppModule } from '../src/app.module';
import { PrismaService } from '../src/prisma/prisma.service';
import * as argon2 from 'argon2';
import { createInMemoryPrisma } from './in-memory-prisma';

describe('StyleHub API Integration & RBAC Tests', () => {
  let app: INestApplication;
  let prismaMock: ReturnType<typeof createInMemoryPrisma>;

  let customerToken: string;
  let ownerToken: string;
  let owner2Token: string;
  let adminToken: string;
  let workerToken: string;
  let salonId: string;

  beforeAll(async () => {
    prismaMock = createInMemoryPrisma();

    // Seed controlled admin directly in DB
    const adminHash = await argon2.hash('AdminPass123!');
    prismaMock.users.push({
      id: 'usr_admin',
      name: 'System Admin',
      email: 'admin@stylehub.dev',
      phone: '+1 555 000 0001',
      passwordHash: adminHash,
      role: PrismaUserRole.ADMIN,
      profileImage: null,
      isActive: true,
      createdAt: new Date(),
      updatedAt: new Date(),
    });

    const moduleRef = await Test.createTestingModule({
      imports: [AppModule],
    })
      .overrideProvider(PrismaService)
      .useValue(prismaMock.client)
      .compile();

    app = moduleRef.createNestApplication();
    app.setGlobalPrefix('api');
    app.use(cookieParser());
    await app.init();
  });

  afterAll(async () => {
    await app.close();
  });

  it('serves the public API root and retains the readiness endpoint', async () => {
    for (const path of ['/api', '/api/']) {
      const root = await request(app.getHttpServer()).get(path).expect(200);
      expect(root.body.data).toEqual({
        service: 'stylehub-api',
        health: '/api/health',
        docs: '/api/docs',
      });
    }
    const health = await request(app.getHttpServer()).get('/api/health').expect(200);
    expect(health.body.data.service).toBe('stylehub-api');
  });

  it('rejects unauthenticated access to protected routes', async () => {
    await request(app.getHttpServer()).get('/api/users/profile').expect(401);
    await request(app.getHttpServer()).get('/api/admin/dashboard').expect(401);
  });

  it('blocks ADMIN registration via public /api/auth/register', async () => {
    await request(app.getHttpServer())
      .post('/api/auth/register')
      .send({
        name: 'Fake Admin',
        email: 'fakeadmin@example.com',
        phone: '+1 555 111 2222',
        password: 'Password123',
        confirmPassword: 'Password123',
        role: 'ADMIN',
        acceptTerms: true,
      })
      .expect(400);
  });

  it('registers Customer & Salon Owners and logs in Admin', async () => {
    const custRes = await request(app.getHttpServer())
      .post('/api/auth/register')
      .send({
        name: 'Claire Customer',
        email: 'claire@example.com',
        phone: '+1 555 200 3000',
        password: 'Password123',
        confirmPassword: 'Password123',
        role: 'CUSTOMER',
        acceptTerms: true,
      })
      .expect(201);

    expect(custRes.body.data).not.toHaveProperty('refreshToken');
    expect(custRes.headers['set-cookie'][0]).toMatch(/HttpOnly/i);
    customerToken = custRes.body.data.accessToken;
    expect(custRes.body.data.user.role).toBe('CUSTOMER');

    const ownerRes = await request(app.getHttpServer())
      .post('/api/auth/register')
      .send({
        name: 'Elena Owner',
        email: 'elena@example.com',
        phone: '+1 555 300 4000',
        password: 'Password123',
        confirmPassword: 'Password123',
        role: 'SALON_OWNER',
        acceptTerms: true,
      })
      .expect(201);

    ownerToken = ownerRes.body.data.accessToken;

    const owner2Res = await request(app.getHttpServer())
      .post('/api/auth/register')
      .send({
        name: 'Second Owner',
        email: 'owner2@example.com',
        phone: '+1 555 300 4009',
        password: 'Password123',
        confirmPassword: 'Password123',
        role: 'SALON_OWNER',
        acceptTerms: true,
      })
      .expect(201);

    owner2Token = owner2Res.body.data.accessToken;

    const adminRes = await request(app.getHttpServer())
      .post('/api/auth/login')
      .send({
        email: 'admin@stylehub.dev',
        password: 'AdminPass123!',
      })
      .expect(200);

    adminToken = adminRes.body.data.accessToken;
  });

  it('prevents Customer from accessing Owner or Admin routes', async () => {
    await request(app.getHttpServer())
      .get('/api/salons/my')
      .set('Authorization', `Bearer ${customerToken}`)
      .expect(403);

    await request(app.getHttpServer())
      .get('/api/admin/dashboard')
      .set('Authorization', `Bearer ${customerToken}`)
      .expect(403);
  });

  it('updates Customer profile & address', async () => {
    const res = await request(app.getHttpServer())
      .patch('/api/users/profile')
      .set('Authorization', `Bearer ${customerToken}`)
      .send({
        name: 'Claire Updated',
        address: '100 Fifth Avenue',
        city: 'New York',
        state: 'NY',
        postalCode: '10011',
      })
      .expect(200);

    expect(res.body.data.name).toBe('Claire Updated');
    expect(res.body.data.customerProfile.city).toBe('New York');
  });

  it('allows Salon Owner to register a salon (immediately APPROVED for discovery) and blocks other owners from editing', async () => {
    const createRes = await request(app.getHttpServer())
      .post('/api/salons')
      .set('Authorization', `Bearer ${ownerToken}`)
      .send({
        name: 'Atelier Lumiere',
        email: 'hello@lumiere.com',
        phone: '+1 555 888 9999',
        description: 'Luxury hair and scalp sanctuary in SoHo Manhattan.',
        category: 'Hair & Styling Studio',
        address: '128 Mercer St',
        city: 'New York',
        state: 'NY',
        postalCode: '10012',
        workingHours: [
          {
            dayOfWeek: DayOfWeek.MONDAY,
            openingTime: '09:00',
            closingTime: '20:00',
            isClosed: false,
          },
        ],
      })
      .expect(201);

    salonId = createRes.body.data.id;
    expect(createRes.body.data.verificationStatus).toBe(VerificationStatus.APPROVED);

    // Newly registered salon is immediately viewable by customers
    await request(app.getHttpServer())
      .get(`/api/salons/${salonId}`)
      .set('Authorization', `Bearer ${customerToken}`)
      .expect(200);

    // Another owner cannot edit this salon
    await request(app.getHttpServer())
      .patch(`/api/salons/${salonId}`)
      .set('Authorization', `Bearer ${owner2Token}`)
      .send({ name: 'Hijacked Name' })
      .expect(403);
  });

  it('allows Owner to create Worker and restricts Worker to assigned salon only', async () => {
    const workerCreate = await request(app.getHttpServer())
      .post('/api/workers')
      .set('Authorization', `Bearer ${ownerToken}`)
      .send({
        salonId,
        name: 'Julian Stylist',
        email: 'julian@lumiere.com',
        phone: '+1 555 777 1212',
        password: 'WorkerPass123',
        specialization: 'Master Colorist',
        experience: 8,
        bio: 'Editorial color specialist.',
      })
      .expect(201);

    expect(workerCreate.body.data.salonId).toBe(salonId);

    const workerLogin = await request(app.getHttpServer())
      .post('/api/auth/login')
      .send({ email: 'julian@lumiere.com', password: 'WorkerPass123' })
      .expect(200);

    workerToken = workerLogin.body.data.accessToken;

    const mySalonRes = await request(app.getHttpServer())
      .get('/api/workers/my-salon')
      .set('Authorization', `Bearer ${workerToken}`)
      .expect(200);

    expect(mySalonRes.body.data.salon.id).toBe(salonId);

    // Worker cannot access another salon or admin dashboard
    await request(app.getHttpServer())
      .get('/api/workers/my-salon?salonId=some_other_salon')
      .set('Authorization', `Bearer ${workerToken}`)
      .expect(403);

    await request(app.getHttpServer())
      .get('/api/admin/dashboard')
      .set('Authorization', `Bearer ${workerToken}`)
      .expect(403);
  });

  it('allows Admin to reject with reason and then approve salon, logging AdminActivity', async () => {
    const rejectRes = await request(app.getHttpServer())
      .patch(`/api/admin/salons/${salonId}/reject`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ reason: 'Please upload a clearer exterior storefront photo.' })
      .expect(200);

    expect(rejectRes.body.data.verificationStatus).toBe(VerificationStatus.REJECTED);
    expect(rejectRes.body.data.rejectionReason).toContain('exterior storefront');

    const approveRes = await request(app.getHttpServer())
      .patch(`/api/admin/salons/${salonId}/approve`)
      .set('Authorization', `Bearer ${adminToken}`)
      .expect(200);

    expect(approveRes.body.data.verificationStatus).toBe(VerificationStatus.APPROVED);

    // Now approved salon is viewable
    await request(app.getHttpServer())
      .get(`/api/salons/${salonId}`)
      .set('Authorization', `Bearer ${customerToken}`)
      .expect(200);

    const dashRes = await request(app.getHttpServer())
      .get('/api/admin/dashboard')
      .set('Authorization', `Bearer ${adminToken}`)
      .expect(200);

    expect(dashRes.body.data.stats.approvedSalons).toBe(1);
    expect(dashRes.body.data.recentActivity.length).toBeGreaterThanOrEqual(2);
  });
});
