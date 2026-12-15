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

/**
 * In-memory relational mock of PrismaService for full HTTP RBAC & workflow integration tests.
 */
function createInMemoryPrisma() {
  const users: any[] = [];
  const customerProfiles: any[] = [];
  const salons: any[] = [];
  const workingHours: any[] = [];
  const workerProfiles: any[] = [];
  const refreshTokens: any[] = [];
  const adminActivities: any[] = [];
  let seq = 1;
  const nextId = (prefix: string) => `${prefix}_${seq++}`;

  const hydrateUser = (u: any, select?: any) => {
    if (!u) return null;
    const cp = customerProfiles.find((c) => c.userId === u.id) || null;
    const wp = workerProfiles.find((w) => w.userId === u.id) || null;
    const full = {
      ...u,
      customerProfile: cp,
      workerProfile: wp
        ? {
            ...wp,
            salon: salons.find((s) => s.id === wp.salonId) || null,
          }
        : null,
      ownedSalons: salons.filter((s) => s.ownerId === u.id),
    };
    if (select) {
      const out: any = {};
      for (const k of Object.keys(select)) {
        if (select[k]) out[k] = full[k];
      }
      return out;
    }
    return full;
  };

  const hydrateSalon = (s: any) => {
    if (!s) return null;
    const owner = users.find((u) => u.id === s.ownerId);
    return {
      ...s,
      owner: owner
        ? { id: owner.id, name: owner.name, email: owner.email, phone: owner.phone }
        : null,
      workingHours: workingHours.filter((wh) => wh.salonId === s.id),
      _count: {
        workers: workerProfiles.filter((w) => w.salonId === s.id).length,
      },
    };
  };

  const client: any = {
    $connect: jest.fn().mockResolvedValue(undefined),
    $disconnect: jest.fn().mockResolvedValue(undefined),
    $queryRaw: jest.fn().mockResolvedValue([{ '?column?': 1 }]),
    $transaction: async (arg: any) => {
      if (typeof arg === 'function') {
        return arg(client);
      }
      return Promise.all(arg);
    },
    user: {
      findUnique: async ({ where, select }: any) => {
        const u = users.find((item) =>
          where.id ? item.id === where.id : item.email === where.email,
        );
        return hydrateUser(u, select);
      },
      findMany: async ({ where, select }: any = {}) => {
        const list = users.filter((u) => {
          if (where?.role && u.role !== where.role) return false;
          if (where?.isActive !== undefined && u.isActive !== where.isActive) return false;
          return true;
        });
        return list.map((u) => hydrateUser(u, select));
      },
      count: async ({ where }: any = {}) =>
        users.filter((u) => (!where?.role ? true : u.role === where.role)).length,
      create: async ({ data, select }: any) => {
        const now = new Date();
        const user = {
          id: nextId('usr'),
          name: data.name,
          email: data.email,
          phone: data.phone ?? null,
          passwordHash: data.passwordHash,
          role: data.role ?? PrismaUserRole.CUSTOMER,
          profileImage: data.profileImage ?? null,
          isActive: data.isActive ?? true,
          createdAt: now,
          updatedAt: now,
        };
        users.push(user);
        if (data.customerProfile?.create) {
          customerProfiles.push({
            id: nextId('cp'),
            userId: user.id,
            address: null,
            city: null,
            state: null,
            postalCode: null,
            latitude: null,
            longitude: null,
            createdAt: now,
            updatedAt: now,
            ...data.customerProfile.create,
          });
        }
        return hydrateUser(user, select);
      },
      update: async ({ where, data, select }: any) => {
        const user = users.find((u) => u.id === where.id);
        Object.assign(user, data, { updatedAt: new Date() });
        return hydrateUser(user, select);
      },
    },
    customerProfile: {
      upsert: async ({ where, create, update }: any) => {
        let cp = customerProfiles.find((c) => c.userId === where.userId);
        if (cp) {
          Object.assign(cp, update, { updatedAt: new Date() });
        } else {
          cp = {
            id: nextId('cp'),
            ...create,
            createdAt: new Date(),
            updatedAt: new Date(),
          };
          customerProfiles.push(cp);
        }
        return cp;
      },
    },
    salon: {
      create: async ({ data }: any) => {
        const now = new Date();
        const { workingHours: whInput, ...rest } = data;
        const salon = {
          id: nextId('sal'),
          ...rest,
          isActive: rest.isActive ?? true,
          createdAt: now,
          updatedAt: now,
        };
        salons.push(salon);
        if (whInput?.create) {
          for (const h of whInput.create) {
            workingHours.push({ id: nextId('wh'), salonId: salon.id, ...h });
          }
        }
        return hydrateSalon(salon);
      },
      findMany: async ({ where }: any = {}) =>
        salons
          .filter((s) => {
            if (where?.ownerId && s.ownerId !== where.ownerId) return false;
            if (where?.verificationStatus && s.verificationStatus !== where.verificationStatus)
              return false;
            return true;
          })
          .map(hydrateSalon),
      findUnique: async ({ where }: any) =>
        hydrateSalon(salons.find((s) => s.id === where.id)),
      count: async ({ where }: any = {}) =>
        salons.filter((s) => {
          if (where?.ownerId && s.ownerId !== where.ownerId) return false;
          if (where?.verificationStatus && s.verificationStatus !== where.verificationStatus)
            return false;
          return true;
        }).length,
      update: async ({ where, data }: any) => {
        const s = salons.find((item) => item.id === where.id);
        Object.assign(s, data, { updatedAt: new Date() });
        return hydrateSalon(s);
      },
    },
    salonWorkingHours: {
      upsert: async ({ where, create, update }: any) => {
        const key = where.salonId_dayOfWeek;
        let existing = workingHours.find(
          (w) => w.salonId === key.salonId && w.dayOfWeek === key.dayOfWeek,
        );
        if (existing) {
          Object.assign(existing, update);
        } else {
          existing = { id: nextId('wh'), ...create };
          workingHours.push(existing);
        }
        return existing;
      },
    },
    workerProfile: {
      create: async ({ data }: any) => {
        const wp = {
          id: nextId('wrk'),
          ...data,
          createdAt: new Date(),
          updatedAt: new Date(),
        };
        workerProfiles.push(wp);
        const u = users.find((item) => item.id === wp.userId);
        const s = salons.find((item) => item.id === wp.salonId);
        return { ...wp, user: u, salon: hydrateSalon(s) };
      },
      findUnique: async ({ where }: any) => {
        const wp = workerProfiles.find((item) =>
          where.id ? item.id === where.id : item.userId === where.userId,
        );
        if (!wp) return null;
        const u = users.find((item) => item.id === wp.userId);
        const s = salons.find((item) => item.id === wp.salonId);
        return { ...wp, user: u, salon: hydrateSalon(s) };
      },
      findMany: async ({ where }: any = {}) =>
        workerProfiles
          .filter((w) => {
            if (where?.salonId?.in) return where.salonId.in.includes(w.salonId);
            return true;
          })
          .map((wp) => ({
            ...wp,
            user: users.find((u) => u.id === wp.userId),
            salon: hydrateSalon(salons.find((s) => s.id === wp.salonId)),
          })),
      count: async ({ where }: any = {}) =>
        workerProfiles.filter((w) =>
          where?.salonId?.in ? where.salonId.in.includes(w.salonId) : true,
        ).length,
      update: async ({ where, data }: any) => {
        const wp = workerProfiles.find((item) => item.id === where.id);
        Object.assign(wp, data, { updatedAt: new Date() });
        return {
          ...wp,
          user: users.find((u) => u.id === wp.userId),
          salon: hydrateSalon(salons.find((s) => s.id === wp.salonId)),
        };
      },
    },
    refreshToken: {
      create: async ({ data }: any) => {
        const rt = { id: nextId('rt'), revokedAt: null, ...data, createdAt: new Date() };
        refreshTokens.push(rt);
        return rt;
      },
      findUnique: async ({ where }: any) => {
        const rt = refreshTokens.find((item) => item.tokenHash === where.tokenHash);
        if (!rt) return null;
        return {
          ...rt,
          user: hydrateUser(users.find((u) => u.id === rt.userId)),
        };
      },
      update: async ({ where, data }: any) => {
        const rt = refreshTokens.find((item) => item.id === where.id);
        Object.assign(rt, data);
        return rt;
      },
      updateMany: async ({ where, data }: any) => {
        for (const rt of refreshTokens) {
          if (
            (!where.tokenHash || rt.tokenHash === where.tokenHash) &&
            (!where.userId || rt.userId === where.userId) &&
            (where.revokedAt === null ? rt.revokedAt === null : true)
          ) {
            Object.assign(rt, data);
          }
        }
        return { count: 1 };
      },
    },
    adminActivity: {
      create: async ({ data }: any) => {
        const act = { id: nextId('act'), ...data, createdAt: new Date() };
        adminActivities.push(act);
        return act;
      },
      findMany: async () =>
        adminActivities.map((a) => ({
          ...a,
          admin: users.find((u) => u.id === a.adminId),
        })),
    },
    contactMessage: {
      create: async ({ data }: any) => ({
        id: nextId('msg'),
        ...data,
        createdAt: new Date(),
      }),
    },
  };

  return { client, users };
}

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

  it('allows Salon Owner to register a salon (starts PENDING) and blocks other owners from editing', async () => {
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
    expect(createRes.body.data.verificationStatus).toBe(VerificationStatus.PENDING);

    // Pending salon cannot be viewed by unrelated customer
    await request(app.getHttpServer())
      .get(`/api/salons/${salonId}`)
      .set('Authorization', `Bearer ${customerToken}`)
      .expect(403);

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
