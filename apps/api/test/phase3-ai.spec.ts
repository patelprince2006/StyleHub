import { INestApplication } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { utcToIstParts } from '@stylehub/shared';
import cookieParser from 'cookie-parser';
import request from 'supertest';

process.env.NODE_ENV = 'test';
process.env.JWT_ACCESS_SECRET = 'phase3-test-access-secret-12345678';
process.env.JWT_REFRESH_SECRET = 'phase3-test-refresh-secret-12345678';
process.env.DATABASE_URL = 'postgresql://test:test@localhost:5432/test';
process.env.REDIS_ENABLED = 'false';
process.env.AI_SERVICE_URL = 'http://127.0.0.1:59999'; // Forces NestJS graceful offline fallback in isolated unit test

import { PHASE3_HAIRSTYLES_SEED, buildPhase3ProductsSeed } from '../prisma/phase3-seed-data';
import { AppModule } from '../src/app.module';
import { AllExceptionsFilter } from '../src/common/filters/http-exception.filter';
import { TransformInterceptor } from '../src/common/interceptors/transform.interceptor';
import { PrismaService } from '../src/prisma/prisma.service';
import { createInMemoryPrisma } from './in-memory-prisma';

describe('StyleHub Phase 3 AI Style Studio & Marketplace Integration', () => {
  let app: INestApplication;
  let customerToken = '';
  let otherCustomerToken = '';
  let salonId = '';
  let serviceId = '';
  let hairstyleId = '';
  let productId = '';

  beforeAll(async () => {
    const mem = createInMemoryPrisma();

    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    })
      .overrideProvider(PrismaService)
      .useValue(mem.client)
      .compile();

    app = moduleFixture.createNestApplication();
    app.setGlobalPrefix('api');
    app.use(cookieParser());
    app.useGlobalFilters(new AllExceptionsFilter());
    app.useGlobalInterceptors(new TransformInterceptor());
    await app.init();

    // Register Owner + Create & Approve Salon + Service
    const ownerRes = await request(app.getHttpServer())
      .post('/api/auth/register')
      .send({
        name: 'Elena Owner',
        email: 'elena.ai@example.com',
        phone: '+91 9820011111',
        password: 'Password123!',
        confirmPassword: 'Password123!',
        role: 'SALON_OWNER',
        acceptTerms: true,
      })
      .expect(201);
    const ownerToken = ownerRes.body.data.accessToken;

    const hours = ['MONDAY', 'TUESDAY', 'WEDNESDAY', 'THURSDAY', 'FRIDAY', 'SATURDAY', 'SUNDAY'].map(
      (day) => ({
        dayOfWeek: day,
        openingTime: '00:00',
        closingTime: '23:55',
        isClosed: false,
      }),
    );

    const salonRes = await request(app.getHttpServer())
      .post('/api/salons')
      .set('Authorization', `Bearer ${ownerToken}`)
      .send({
        name: 'Urban Cuts AI Test Studio',
        email: 'studio@urbancuts.in',
        phone: '+91 9820022222',
        description: 'Specialist precision fade and textured crop studio in Bandra West.',
        category: 'Hair & Styling Studio',
        address: 'Hill Road, Bandra West',
        city: 'Mumbai',
        state: 'Maharashtra',
        postalCode: '400050',
        latitude: 19.0596,
        longitude: 72.8295,
        workingHours: hours,
      });
    salonId = salonRes.body.data.id;
    mem.salons[0].verificationStatus = 'APPROVED';
    mem.salons[0].averageRating = 4.9;
    mem.salons[0].reviewCount = 24;

    const wrkRes = await request(app.getHttpServer())
      .post(`/api/salons/${salonId}/workers`)
      .set('Authorization', `Bearer ${ownerToken}`)
      .send({
        name: 'Vikram Stylist',
        email: 'vikram.ai@urbancuts.in',
        phone: '+91 9820033333',
        password: 'Password123!',
        specialization: 'Mid Fade & Textured Crop Specialist',
        experience: 8,
      })
      .expect(201);
    const workerId = wrkRes.body.data.id;

    const svcRes = await request(app.getHttpServer())
      .post(`/api/salons/${salonId}/services`)
      .set('Authorization', `Bearer ${ownerToken}`)
      .send({
        name: 'Signature Mid Fade Cut',
        category: 'Haircut & Styling',
        description: 'Precision fade haircut tailored to facial proportions.',
        price: 650,
        durationMinutes: 45,
        genderFocus: 'MEN',
        workerIds: [workerId],
      })
      .expect(201);
    serviceId = svcRes.body.data.id;

    // Seed Hairstyles & Products into in-memory store
    for (const hs of PHASE3_HAIRSTYLES_SEED) {
      await mem.client.hairstyle.upsert({
        where: { slug: hs.slug },
        create: hs,
        update: hs,
      });
    }
    hairstyleId = mem.hairstyles[0].id;

    const prods = buildPhase3ProductsSeed({
      salon1Id: salonId,
      salon2Id: salonId,
      salon3Id: salonId,
    });
    await mem.client.product.createMany({ data: prods });
    productId = mem.products[0].id;

    // Register Customer 1 & Customer 2
    const cust1Res = await request(app.getHttpServer())
      .post('/api/auth/register')
      .send({
        name: 'Aarav Customer',
        email: 'aarav.ai@example.com',
        phone: '+91 9820044444',
        password: 'Password123!',
        confirmPassword: 'Password123!',
        role: 'CUSTOMER',
        acceptTerms: true,
      })
      .expect(201);
    customerToken = cust1Res.body.data.accessToken;

    const cust2Res = await request(app.getHttpServer())
      .post('/api/auth/register')
      .send({
        name: 'Riya Privacy',
        email: 'riya.ai@example.com',
        phone: '+91 9820055555',
        password: 'Password123!',
        confirmPassword: 'Password123!',
        role: 'CUSTOMER',
        acceptTerms: true,
      })
      .expect(201);
    otherCustomerToken = cust2Res.body.data.accessToken;
  });

  afterAll(async () => {
    await app.close();
  });

  it('lists all 19 seeded hairstyles and filters by MEN / WOMEN categories', async () => {
    const allRes = await request(app.getHttpServer()).get('/api/ai/hairstyles').expect(200);
    expect(allRes.body.data.length).toBe(19);

    const menRes = await request(app.getHttpServer())
      .get('/api/ai/hairstyles?category=MEN')
      .expect(200);
    expect(menRes.body.data.length).toBe(11);

    const womenRes = await request(app.getHttpServer())
      .get('/api/ai/hairstyles?category=WOMEN')
      .expect(200);
    expect(womenRes.body.data.length).toBe(8);
  });

  it('rejects unauthenticated image upload and requires explicit privacy consent', async () => {
    await request(app.getHttpServer()).post('/api/ai/face-analysis').expect(401);

    const noConsent = await request(app.getHttpServer())
      .post('/api/ai/face-analysis')
      .set('Authorization', `Bearer ${customerToken}`)
      .field('consentGranted', 'false')
      .attach('image', Buffer.from([0xff, 0xd8, 0xff]), {
        filename: 'test.jpg',
        contentType: 'image/jpeg',
      })
      .expect(400);

    expect(noConsent.body.message.toLowerCase()).toContain('consent');
  });

  it('recommends hairstyles + real database services + weighted database salons and links to booking', async () => {
    const styleRec = await request(app.getHttpServer())
      .post('/api/ai/recommendations/hairstyles')
      .send({
        faceShape: 'ROUND',
        hairLength: 'MEDIUM',
        hairTexture: 'STRAIGHT',
        hairType: 'MEDIUM',
        maintenance: 'LOW',
        preferredCategory: 'MEN',
      })
      .expect(201);

    expect(styleRec.body.data.recommendations.length).toBeGreaterThan(0);
    expect(styleRec.body.data.recommendations[0].relatedServices.length).toBeGreaterThan(0);

    const salonRec = await request(app.getHttpServer())
      .post('/api/ai/recommendations/salons')
      .set('Authorization', `Bearer ${customerToken}`)
      .send({
        hairstyleId,
        hairstyleName: 'Mid Fade',
        lat: 19.06,
        lng: 72.83,
        radiusKm: 15,
      })
      .expect(201);

    const ranked = salonRec.body.data.recommendations;
    expect(ranked.length).toBeGreaterThan(0);
    expect(ranked[0].salonId).toBe(salonId);
    expect(ranked[0].matchingService.id).toBe(serviceId);
    expect(ranked[0].reasons.length).toBeGreaterThan(0);

    // Connect AI recommendation directly to Phase 2 booking creation with hairstyleId stored
    const tomorrowIst = utcToIstParts(new Date(Date.now() + 24 * 60 * 60 * 1000)).dateStr;
    const availRes = await request(app.getHttpServer())
      .get(`/api/salons/${salonId}/availability?date=${tomorrowIst}&serviceId=${serviceId}`)
      .expect(200);
    const slotTime = availRes.body.data.slots[0]?.startTime;
    expect(slotTime).toBeDefined();

    const bookRes = await request(app.getHttpServer())
      .post('/api/bookings')
      .set('Authorization', `Bearer ${customerToken}`)
      .send({
        salonId,
        serviceId,
        bookingDate: tomorrowIst,
        startTime: slotTime,
        hairstyleId,
      })
      .expect(201);

    expect(bookRes.body.data.hairstyleId).toBe(hairstyleId);
    expect(bookRes.body.data.styleNameSnapshot).toBe('Low Fade');
  });

  it('saves, protects cross-user privacy, favorites, and deletes AI style results', async () => {
    const saveRes = await request(app.getHttpServer())
      .post('/api/ai/styles/save')
      .set('Authorization', `Bearer ${customerToken}`)
      .send({
        hairstyleId,
        hairstyleNameSnapshot: 'Low Fade',
        generatedImageReference: 'data:image/jpeg;base64,/9j/4AAQSkZJRg==',
        providerMode: 'local_cv_demo',
        isFavorite: false,
      })
      .expect(201);

    const styleResultId = saveRes.body.data.id;

    // Cross-user privacy enforcement: Customer 2 cannot toggle or delete Customer 1's saved image
    await request(app.getHttpServer())
      .patch(`/api/ai/styles/${styleResultId}/favorite`)
      .set('Authorization', `Bearer ${otherCustomerToken}`)
      .expect(403);

    await request(app.getHttpServer())
      .delete(`/api/ai/styles/${styleResultId}`)
      .set('Authorization', `Bearer ${otherCustomerToken}`)
      .expect(403);

    // Owner customer can favorite & delete
    const favRes = await request(app.getHttpServer())
      .patch(`/api/ai/styles/${styleResultId}/favorite`)
      .set('Authorization', `Bearer ${customerToken}`)
      .expect(200);
    expect(favRes.body.data.isFavorite).toBe(true);

    await request(app.getHttpServer())
      .delete(`/api/ai/styles/${styleResultId}`)
      .set('Authorization', `Bearer ${customerToken}`)
      .expect(200);
  });

  it('supports real product marketplace listing, cart, checkout, and grounded AI assistant chat', async () => {
    const prodsRes = await request(app.getHttpServer())
      .get('/api/products?hairstyle=Textured%20Crop')
      .expect(200);
    expect(prodsRes.body.data.length).toBeGreaterThan(0);

    await request(app.getHttpServer())
      .post('/api/products/cart')
      .set('Authorization', `Bearer ${customerToken}`)
      .send({ productId, quantity: 2 })
      .expect(201);

    const orderRes = await request(app.getHttpServer())
      .post('/api/products/cart/checkout')
      .set('Authorization', `Bearer ${customerToken}`)
      .send({ shippingAddress: '201 Marine Drive, Mumbai' })
      .expect(201);
    expect(orderRes.body.data.items.length).toBe(1);

    const chatRes = await request(app.getHttpServer())
      .post('/api/ai/chat')
      .set('Authorization', `Bearer ${customerToken}`)
      .send({
        message: 'Suggest a product for styling my textured crop',
        preferredHairstyle: 'Textured Crop',
      })
      .expect(201);

    expect(chatRes.body.data.chatId).toBeDefined();
    expect(chatRes.body.data.message.recommendedProducts.length).toBeGreaterThan(0);
  });
});
