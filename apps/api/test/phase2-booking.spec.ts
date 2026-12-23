import { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import {
  BookingStatus,
  DayOfWeek,
  SalonOperationalStatus,
  UserRole as PrismaUserRole,
} from '@prisma/client';
import { utcToIstParts } from '@stylehub/shared';
import * as argon2 from 'argon2';
import cookieParser from 'cookie-parser';
import request from 'supertest';

process.env.NODE_ENV = 'test';
process.env.DATABASE_URL = 'postgresql://test:test@localhost:5432/test_db';
process.env.JWT_ACCESS_SECRET = 'integration-test-access-secret-min-32-chars';
process.env.JWT_REFRESH_SECRET = 'integration-test-refresh-secret-min-32-chars';
process.env.REDIS_ENABLED = 'false';

import { AppModule } from '../src/app.module';
import { PrismaService } from '../src/prisma/prisma.service';
import { createInMemoryPrisma } from './in-memory-prisma';

describe('StyleHub Phase 2 Discovery, Availability, Bookings & Notifications Tests', () => {
  let app: INestApplication;
  let prismaMock: ReturnType<typeof createInMemoryPrisma>;

  let adminToken: string;
  let ownerToken: string;
  let customerToken: string;
  let workerToken: string;

  let salonId: string;
  let workerId: string;
  let serviceId: string;
  let bookingId: string;
  let futureDateIst: string;

  beforeAll(async () => {
    prismaMock = createInMemoryPrisma();

    const adminHash = await argon2.hash('AdminPass123!');
    prismaMock.users.push({
      id: 'usr_admin',
      name: 'System Admin',
      email: 'admin@stylehub.dev',
      phone: '+91 98200 00001',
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

    // Pick a date 3 days in the future in Asia/Kolkata
    const future = new Date(Date.now() + 3 * 24 * 60 * 60 * 1000);
    futureDateIst = utcToIstParts(future).dateStr;

    const adminRes = await request(app.getHttpServer())
      .post('/api/auth/login')
      .send({ email: 'admin@stylehub.dev', password: 'AdminPass123!' })
      .expect(200);
    adminToken = adminRes.body.data.accessToken;

    const custRes = await request(app.getHttpServer())
      .post('/api/auth/register')
      .send({
        name: 'Ananya Guest',
        email: 'ananya@example.com',
        phone: '+91 98201 11111',
        password: 'Password123',
        confirmPassword: 'Password123',
        role: 'CUSTOMER',
        acceptTerms: true,
      })
      .expect(201);
    customerToken = custRes.body.data.accessToken;

    const ownerRes = await request(app.getHttpServer())
      .post('/api/auth/register')
      .send({
        name: 'Elena Owner',
        email: 'elena.p2@example.com',
        phone: '+91 98201 22222',
        password: 'Password123',
        confirmPassword: 'Password123',
        role: 'SALON_OWNER',
        acceptTerms: true,
      })
      .expect(201);
    ownerToken = ownerRes.body.data.accessToken;

    const allDays = Object.values(DayOfWeek).map((day) => ({
      dayOfWeek: day,
      openingTime: '09:00',
      closingTime: '20:00',
      breakStart: '13:00',
      breakEnd: '14:00',
      isClosed: false,
    }));

    const salonRes = await request(app.getHttpServer())
      .post('/api/salons')
      .set('Authorization', `Bearer ${ownerToken}`)
      .send({
        name: 'Atelier Bandra Studio',
        email: 'hello@atelierbandra.in',
        phone: '+91 22 2640 1100',
        description: 'Luxury haircut, styling, and botanical hair spa studio in Mumbai.',
        category: 'Hair & Styling Studio',
        address: '128 Chapel Road, Bandra West',
        city: 'Mumbai',
        state: 'Maharashtra',
        postalCode: '400050',
        latitude: 19.0596,
        longitude: 72.8295,
        slotIntervalMinutes: 30,
        bufferMinutes: 0,
        cancellationWindowMinutes: 120,
        workingHours: allDays,
      })
      .expect(201);
    salonId = salonRes.body.data.id;

    await request(app.getHttpServer())
      .patch(`/api/admin/salons/${salonId}/approve`)
      .set('Authorization', `Bearer ${adminToken}`)
      .expect(200);

    const workerRes = await request(app.getHttpServer())
      .post(`/api/salons/${salonId}/workers`)
      .set('Authorization', `Bearer ${ownerToken}`)
      .send({
        name: 'Julian Stylist',
        email: 'julian.p2@example.com',
        phone: '+91 98201 33333',
        password: 'WorkerPass123',
        specialization: 'Master Haircut & Colour Specialist',
        experience: 8,
      })
      .expect(201);
    workerId = workerRes.body.data.id;

    const workerLogin = await request(app.getHttpServer())
      .post('/api/auth/login')
      .send({ email: 'julian.p2@example.com', password: 'WorkerPass123' })
      .expect(200);
    workerToken = workerLogin.body.data.accessToken;

    const serviceRes = await request(app.getHttpServer())
      .post(`/api/salons/${salonId}/services`)
      .set('Authorization', `Bearer ${ownerToken}`)
      .send({
        name: 'Precision Signature Haircut',
        category: 'Haircut & Styling',
        description: 'Bespoke consultation, wash, cut, and finish.',
        price: 1200,
        durationMinutes: 60,
        genderFocus: 'UNISEX',
        workerIds: [workerId],
      })
      .expect(201);
    serviceId = serviceRes.body.data.id;
  });

  afterAll(async () => {
    await app.close();
  });

  it('discovers approved salons and calculates nearby geolocation distance', async () => {
    const discRes = await request(app.getHttpServer())
      .get('/api/salons?city=Mumbai&haircutSpecialist=true')
      .expect(200);

    expect(discRes.body.data.length).toBe(1);
    expect(discRes.body.data[0].startingPrice).toBe(1200);

    const nearbyRes = await request(app.getHttpServer())
      .get('/api/salons/nearby?lat=19.0607&lng=72.8267&radiusKm=10')
      .expect(200);
    expect(nearbyRes.body.data.length).toBe(1);
    expect(nearbyRes.body.data[0].distanceKm).toBeLessThan(2);

    // Strict discover radius filter returns empty when no salon is within radiusKm
    const strictFarRes = await request(app.getHttpServer())
      .get('/api/salons?lat=28.6139&lng=77.2090&radiusKm=10')
      .expect(200);
    expect(strictFarRes.body.data.length).toBe(0);

    // Nearby endpoint gracefully falls back to nearest/best salons with radiusFallback flag
    const farRes = await request(app.getHttpServer())
      .get('/api/salons/nearby?lat=28.6139&lng=77.2090&radiusKm=10')
      .expect(200);
    expect(farRes.body.data.length).toBe(1);
    expect(farRes.body.meta.radiusFallback).toBe(true);
  });

  it('calculates availability slots excluding breaks, holidays, and worker leaves', async () => {
    const availRes = await request(app.getHttpServer())
      .get(`/api/salons/${salonId}/availability?date=${futureDateIst}&serviceId=${serviceId}`)
      .expect(200);

    expect(availRes.body.data.isOpenForDate).toBe(true);
    const slotTimes = availRes.body.data.slots.map((s: any) => s.startTime);
    expect(slotTimes).toContain('10:00');
    // 13:00–14:00 is lunch break, so 13:00 and 12:30 (60min overlaps 13:00) must not be available
    expect(slotTimes).not.toContain('13:00');
    expect(slotTimes).not.toContain('12:30');
  });

  it('creates PENDING booking using server-side price, prevents double-booking, and dispatches notifications', async () => {
    const createRes = await request(app.getHttpServer())
      .post('/api/bookings')
      .set('Authorization', `Bearer ${customerToken}`)
      .send({
        salonId,
        serviceId,
        workerId: null, // Any available worker
        bookingDate: futureDateIst,
        startTime: '10:00',
        notes: 'Please keep layers soft.',
      })
      .expect(201);

    bookingId = createRes.body.data.id;
    expect(createRes.body.data.status).toBe(BookingStatus.PENDING);
    expect(createRes.body.data.priceSnapshot).toBe(1200);
    expect(createRes.body.data.workerId).toBe(workerId);

    // Second booking at overlapping time (10:30 for 60 min) must fail with 409 Conflict!
    await request(app.getHttpServer())
      .post('/api/bookings')
      .set('Authorization', `Bearer ${customerToken}`)
      .send({
        salonId,
        serviceId,
        workerId,
        bookingDate: futureDateIst,
        startTime: '10:30',
      })
      .expect(409);

    // Owner and customer should have received notifications
    const ownerNotifs = await request(app.getHttpServer())
      .get('/api/notifications?unreadOnly=true')
      .set('Authorization', `Bearer ${ownerToken}`)
      .expect(200);
    expect(ownerNotifs.body.data.length).toBeGreaterThanOrEqual(1);
  });

  it('supports owner/worker acceptance, rescheduling, completion, and review rating recalculation', async () => {
    const acceptRes = await request(app.getHttpServer())
      .patch(`/api/bookings/${bookingId}/accept`)
      .set('Authorization', `Bearer ${ownerToken}`)
      .expect(200);
    expect(acceptRes.body.data.status).toBe(BookingStatus.ACCEPTED);

    await request(app.getHttpServer())
      .patch(`/api/bookings/${bookingId}/no-show`)
      .set('Authorization', `Bearer ${ownerToken}`)
      .expect(400);
    await request(app.getHttpServer())
      .get(`/api/bookings/${bookingId}/alternatives?date=${acceptRes.body.data.bookingDate}`)
      .set('Authorization', `Bearer ${ownerToken}`)
      .expect(200);

    // Reschedule to 16:00 IST
    const reschedRes = await request(app.getHttpServer())
      .patch(`/api/bookings/${bookingId}/reschedule`)
      .set('Authorization', `Bearer ${workerToken}`)
      .send({
        bookingDate: futureDateIst,
        startTime: '16:00',
      })
      .expect(200);
    expect(reschedRes.body.data.startTimeLocal).toBe(acceptRes.body.data.startTimeLocal);
    const path='/api/bookings/changes/'+reschedRes.body.data.proposalId;
    await request(app.getHttpServer()).patch(path).set('Authorization',`Bearer ${workerToken}`).send({accept:true}).expect(403);
    const confirmed=await request(app.getHttpServer()).patch(path).set('Authorization',`Bearer ${customerToken}`).send({accept:true}).expect(200);
    expect(confirmed.body.data.startTimeLocal).toBe('16:00');
    expect(confirmed.body.data.endTimeLocal).toBe('17:00');
    await request(app.getHttpServer()).patch(path).set('Authorization',`Bearer ${customerToken}`).send({accept:true}).expect(404);

    // Complete booking
    const completeRes = await request(app.getHttpServer())
      .patch(`/api/bookings/${bookingId}/complete`)
      .set('Authorization', `Bearer ${ownerToken}`)
      .expect(200);
    expect(completeRes.body.data.status).toBe(BookingStatus.COMPLETED);

    // Customer submits review -> salon rating updates
    const reviewRes = await request(app.getHttpServer())
      .post('/api/reviews')
      .set('Authorization', `Bearer ${customerToken}`)
      .send({
        salonId,
        bookingId,
        rating: 5,
        comment: 'Punctual, clean, and an amazing haircut experience!',
      })
      .expect(201);
    expect(reviewRes.body.data.rating).toBe(5);

    const salonRes = await request(app.getHttpServer())
      .get(`/api/salons/${salonId}`)
      .expect(200);
    expect(salonRes.body.data.averageRating).toBe(5);
    expect(salonRes.body.data.reviewCount).toBe(1);
  });

  it('enforces salon operational status (TEMPORARILY_CLOSED blocks availability & bookings)', async () => {
    await request(app.getHttpServer())
      .patch(`/api/salons/${salonId}/status`)
      .set('Authorization', `Bearer ${ownerToken}`)
      .send({
        operationalStatus: SalonOperationalStatus.TEMPORARILY_CLOSED,
        manualClosureReason: 'Private event today',
      })
      .expect(200);

    const availRes = await request(app.getHttpServer())
      .get(`/api/salons/${salonId}/availability?date=${futureDateIst}&serviceId=${serviceId}`)
      .expect(200);
    expect(availRes.body.data.isOpenForDate).toBe(false);
    expect(availRes.body.data.slots.length).toBe(0);

    await request(app.getHttpServer())
      .post('/api/bookings')
      .set('Authorization', `Bearer ${customerToken}`)
      .send({
        salonId,
        serviceId,
        bookingDate: futureDateIst,
        startTime: '11:00',
      })
      .expect(400);

    // Reopen
    await request(app.getHttpServer())
      .patch(`/api/salons/${salonId}/status`)
      .set('Authorization', `Bearer ${ownerToken}`)
      .send({ operationalStatus: SalonOperationalStatus.OPEN })
      .expect(200);
  });

  it('allows customer to favorite/unfavorite salon and mark notifications read', async () => {
    await request(app.getHttpServer())
      .post(`/api/favorites/${salonId}`)
      .set('Authorization', `Bearer ${customerToken}`)
      .expect(201);

    const favs = await request(app.getHttpServer())
      .get('/api/favorites')
      .set('Authorization', `Bearer ${customerToken}`)
      .expect(200);
    expect(favs.body.data.length).toBe(1);

    await request(app.getHttpServer())
      .delete(`/api/favorites/${salonId}`)
      .set('Authorization', `Bearer ${customerToken}`)
      .expect(200);

    await request(app.getHttpServer())
      .patch('/api/notifications/read-all')
      .set('Authorization', `Bearer ${customerToken}`)
      .expect(200);

    const unread = await request(app.getHttpServer())
      .get('/api/notifications/unread-count')
      .set('Authorization', `Bearer ${customerToken}`)
      .expect(200);
    expect(unread.body.data.unreadCount).toBe(0);
  });

  it('supports booking rejection with reason and policy-checked customer cancellation', async () => {
    const b1 = await request(app.getHttpServer())
      .post('/api/bookings')
      .set('Authorization', `Bearer ${customerToken}`)
      .send({
        salonId,
        serviceId,
        workerId,
        bookingDate: futureDateIst,
        startTime: '14:30',
      })
      .expect(201);

    const rej = await request(app.getHttpServer())
      .patch(`/api/bookings/${b1.body.data.id}/reject`)
      .set('Authorization', `Bearer ${ownerToken}`)
      .send({ reason: 'Stylist unavailable for extended session' })
      .expect(200);
    expect(rej.body.data.status).toBe(BookingStatus.REJECTED);
    expect(rej.body.data.rejectionReason).toContain('Stylist unavailable');

    const b2 = await request(app.getHttpServer())
      .post('/api/bookings')
      .set('Authorization', `Bearer ${customerToken}`)
      .send({
        salonId,
        serviceId,
        workerId,
        bookingDate: futureDateIst,
        startTime: '14:30',
      })
      .expect(201);

    const can = await request(app.getHttpServer())
      .patch(`/api/bookings/${b2.body.data.id}/cancel`)
      .set('Authorization', `Bearer ${customerToken}`)
      .send({ reason: 'Plans changed' })
      .expect(200);
    expect(can.body.data.status).toBe(BookingStatus.CANCELLED);
  });
});
