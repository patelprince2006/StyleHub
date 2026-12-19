import {
  BookingStatus,
  DayOfWeek,
  GenderFocus,
  NotificationType,
  PrismaClient,
  SalonOperationalStatus,
  UserRole,
  VerificationStatus,
} from '@prisma/client';
import { istLocalToUtcDate, utcToIstParts } from '@stylehub/shared';
import * as argon2 from 'argon2';
import { existsSync, readFileSync } from 'fs';
import { resolve } from 'path';
import {
  buildPhase3ProductsSeed,
  PHASE3_HAIRSTYLES_SEED,
} from './phase3-seed-data';

function loadEnvIfMissing() {
  for (const rel of ['.env', '../.env', '../../.env']) {
    const full = resolve(__dirname, rel);
    if (!existsSync(full)) continue;
    const raw = readFileSync(full, 'utf8').replace(/^\uFEFF/, '');
    for (const line of raw.split(/\r?\n/)) {
      const trimmed = line.trim();
      if (!trimmed || trimmed.startsWith('#')) continue;
      const eqIdx = trimmed.indexOf('=');
      if (eqIdx === -1) continue;
      const key = trimmed.slice(0, eqIdx).trim();
      let val = trimmed.slice(eqIdx + 1).trim();
      if (
        (val.startsWith('"') && val.endsWith('"')) ||
        (val.startsWith("'") && val.endsWith("'"))
      ) {
        val = val.slice(1, -1);
      }
      if (!process.env[key]) {
        process.env[key] = val;
      }
    }
  }
}

loadEnvIfMissing();

const prisma = new PrismaClient();

const DEFAULT_HOURS = [
  { dayOfWeek: DayOfWeek.MONDAY, openingTime: '09:30', closingTime: '20:30', breakStart: '13:30', breakEnd: '14:15', isClosed: false },
  { dayOfWeek: DayOfWeek.TUESDAY, openingTime: '09:30', closingTime: '20:30', breakStart: '13:30', breakEnd: '14:15', isClosed: false },
  { dayOfWeek: DayOfWeek.WEDNESDAY, openingTime: '09:30', closingTime: '20:30', breakStart: '13:30', breakEnd: '14:15', isClosed: false },
  { dayOfWeek: DayOfWeek.THURSDAY, openingTime: '09:30', closingTime: '21:00', breakStart: '13:30', breakEnd: '14:15', isClosed: false },
  { dayOfWeek: DayOfWeek.FRIDAY, openingTime: '09:30', closingTime: '21:00', breakStart: '13:30', breakEnd: '14:15', isClosed: false },
  { dayOfWeek: DayOfWeek.SATURDAY, openingTime: '09:00', closingTime: '21:00', breakStart: '13:30', breakEnd: '14:00', isClosed: false },
  { dayOfWeek: DayOfWeek.SUNDAY, openingTime: '10:00', closingTime: '19:00', breakStart: null, breakEnd: null, isClosed: false },
];

const DEFAULT_WORKER_SCHEDULES = DEFAULT_HOURS.map((h) => ({
  dayOfWeek: h.dayOfWeek,
  startTime: h.openingTime,
  endTime: h.closingTime,
  breakStart: h.breakStart,
  breakEnd: h.breakEnd,
  isAvailable: !h.isClosed,
}));

async function main() {
  const adminEmail = process.env.SEED_ADMIN_EMAIL || 'admin@stylehub.dev';
  const adminPassword = process.env.SEED_ADMIN_PASSWORD || 'ChangeMeAdmin123!';
  const adminName = process.env.SEED_ADMIN_NAME || 'StyleHub Administrator';

  const devPasswordHash = await argon2.hash('StyleHub123!');
  const adminPasswordHash = await argon2.hash(adminPassword);

  // 1. Seed Admin
  const admin = await prisma.user.upsert({
    where: { email: adminEmail },
    update: { name: adminName, role: UserRole.ADMIN, isActive: true },
    create: {
      name: adminName,
      email: adminEmail,
      phone: '+91 98200 00001',
      passwordHash: adminPasswordHash,
      role: UserRole.ADMIN,
      isActive: true,
    },
  });

  // 2. Seed Customers
  const customer1 = await prisma.user.upsert({
    where: { email: 'claire.bennett@example.com' },
    update: {},
    create: {
      name: 'Ananya Sharma',
      email: 'claire.bennett@example.com',
      phone: '+91 98201 44120',
      passwordHash: devPasswordHash,
      role: UserRole.CUSTOMER,
      profileImage: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=400&q=80',
      customerProfile: {
        create: {
          address: '14 Pali Hill, Bandra West',
          city: 'Mumbai',
          state: 'Maharashtra',
          postalCode: '400050',
          latitude: 19.0607,
          longitude: 72.8267,
        },
      },
    },
  });

  const customer2 = await prisma.user.upsert({
    where: { email: 'arjun.kapoor@example.com' },
    update: {},
    create: {
      name: 'Arjun Kapoor',
      email: 'arjun.kapoor@example.com',
      phone: '+91 98450 22311',
      passwordHash: devPasswordHash,
      role: UserRole.CUSTOMER,
      profileImage: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=400&q=80',
      customerProfile: {
        create: {
          address: '100 Feet Road, Indiranagar',
          city: 'Bengaluru',
          state: 'Karnataka',
          postalCode: '560038',
          latitude: 12.9716,
          longitude: 77.6412,
        },
      },
    },
  });

  // 3. Seed Salon Owners
  const owner1 = await prisma.user.upsert({
    where: { email: 'elena.rodriguez@atelierlumiere.com' },
    update: {},
    create: {
      name: 'Elena Rodriguez',
      email: 'elena.rodriguez@atelierlumiere.com',
      phone: '+91 98200 11223',
      passwordHash: devPasswordHash,
      role: UserRole.SALON_OWNER,
      profileImage: 'https://images.unsplash.com/photo-1580489944761-15a19d654956?w=400&q=80',
    },
  });

  const owner2 = await prisma.user.upsert({
    where: { email: 'marcus.chen@maisonnoir.com' },
    update: {},
    create: {
      name: 'Rohan Malhotra',
      email: 'marcus.chen@maisonnoir.com',
      phone: '+91 98111 99812',
      passwordHash: devPasswordHash,
      role: UserRole.SALON_OWNER,
      profileImage: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=400&q=80',
    },
  });

  const owner3 = await prisma.user.upsert({
    where: { email: 'meera.nair@kurostudio.in' },
    update: {},
    create: {
      name: 'Meera Nair',
      email: 'meera.nair@kurostudio.in',
      phone: '+91 98451 88776',
      passwordHash: devPasswordHash,
      role: UserRole.SALON_OWNER,
      profileImage: 'https://images.unsplash.com/photo-1544005313-94ddf0286df2?w=400&q=80',
    },
  });

  // 4. Seed Salons
  let salon1 = await prisma.salon.findFirst({
    where: { ownerId: owner1.id, name: 'Atelier Lumière Bandra' },
  });
  if (!salon1) {
    salon1 = await prisma.salon.create({
      data: {
        ownerId: owner1.id,
        name: 'Atelier Lumière Bandra',
        email: 'concierge@atelierlumiere.com',
        phone: '+91 22 2640 1100',
        description:
          'An architectural hair, colour, and botanical scalp ritual sanctuary in Bandra West. Specializing in precision haircuts, dimensional balayage, and restorative hair spa rituals.',
        category: 'Hair & Styling Studio',
        genderFocus: GenderFocus.UNISEX,
        logo: 'https://images.unsplash.com/photo-1522337360788-8b13dee7a37e?w=300&q=80',
        coverImage: 'https://images.unsplash.com/photo-1560066984-138dadb4c035?w=1200&q=80',
        gallery: [
          'https://images.unsplash.com/photo-1560066984-138dadb4c035?w=1200&q=80',
          'https://images.unsplash.com/photo-1522337360788-8b13dee7a37e?w=1200&q=80',
          'https://images.unsplash.com/photo-1562322140-8baeececf3df?w=1200&q=80',
        ],
        address: '128 Chapel Road, Bandra West',
        city: 'Mumbai',
        state: 'Maharashtra',
        postalCode: '400050',
        latitude: 19.0596,
        longitude: 72.8295,
        verificationStatus: VerificationStatus.APPROVED,
        operationalStatus: SalonOperationalStatus.OPEN,
        slotIntervalMinutes: 30,
        bufferMinutes: 0,
        cancellationWindowMinutes: 120,
        cancellationPolicy: 'Free cancellation or reschedule up to 2 hours before your slot.',
        workingHours: { create: DEFAULT_HOURS },
      },
    });
  }

  let salon2 = await prisma.salon.findFirst({
    where: { ownerId: owner2.id, name: 'Maison Noir Grooming & Spa' },
  });
  if (!salon2) {
    salon2 = await prisma.salon.create({
      data: {
        ownerId: owner2.id,
        name: 'Maison Noir Grooming & Spa',
        email: 'hello@maisonnoir.com',
        phone: '+91 22 4890 9900',
        description:
          'Modern bespoke grooming, zero-line skin fades, hot-towel straight-razor shaves, and charcoal facials in Lower Parel.',
        category: 'Barbershop & Grooming',
        genderFocus: GenderFocus.MEN,
        logo: 'https://images.unsplash.com/photo-1585747860715-2ba37e788b70?w=300&q=80',
        coverImage: 'https://images.unsplash.com/photo-1503951914875-452162b0f3f1?w=1200&q=80',
        gallery: [
          'https://images.unsplash.com/photo-1503951914875-452162b0f3f1?w=1200&q=80',
          'https://images.unsplash.com/photo-1585747860715-2ba37e788b70?w=1200&q=80',
        ],
        address: 'High Street Phoenix, Lower Parel',
        city: 'Mumbai',
        state: 'Maharashtra',
        postalCode: '400013',
        latitude: 18.9949,
        longitude: 72.8245,
        verificationStatus: VerificationStatus.APPROVED,
        operationalStatus: SalonOperationalStatus.OPEN,
        slotIntervalMinutes: 30,
        bufferMinutes: 0,
        cancellationWindowMinutes: 120,
        cancellationPolicy: 'Please cancel or reschedule at least 2 hours prior to appointment.',
        workingHours: { create: DEFAULT_HOURS },
      },
    });
  }

  let salon3 = await prisma.salon.findFirst({
    where: { ownerId: owner3.id, name: 'Kuro Botanical Hair Lab' },
  });
  if (!salon3) {
    salon3 = await prisma.salon.create({
      data: {
        ownerId: owner3.id,
        name: 'Kuro Botanical Hair Lab',
        email: 'bookings@kurostudio.in',
        phone: '+91 80 4120 7788',
        description:
          'Japanese-inspired dry cutting, keratin silk therapy, and micro-mist scalp care on 100 Feet Road, Indiranagar.',
        category: 'Unisex Luxury Salon',
        genderFocus: GenderFocus.UNISEX,
        logo: 'https://images.unsplash.com/photo-1522337360788-8b13dee7a37e?w=300&q=80',
        coverImage: 'https://images.unsplash.com/photo-1521590832167-7bcbfaa6381f?w=1200&q=80',
        gallery: [
          'https://images.unsplash.com/photo-1521590832167-7bcbfaa6381f?w=1200&q=80',
          'https://images.unsplash.com/photo-1570172619644-dfd03ed5d881?w=1200&q=80',
        ],
        address: '742 100 Feet Road, Indiranagar',
        city: 'Bengaluru',
        state: 'Karnataka',
        postalCode: '560038',
        latitude: 12.9784,
        longitude: 77.6408,
        verificationStatus: VerificationStatus.APPROVED,
        operationalStatus: SalonOperationalStatus.OPEN,
        slotIntervalMinutes: 30,
        bufferMinutes: 0,
        cancellationWindowMinutes: 180,
        cancellationPolicy: 'Free changes up to 3 hours before scheduled service.',
        workingHours: { create: DEFAULT_HOURS },
      },
    });
  }

  // 5. Seed Workers with Schedules
  const worker1User = await prisma.user.upsert({
    where: { email: 'julian.moreau@atelierlumiere.com' },
    update: {},
    create: {
      name: 'Julian Moreau',
      email: 'julian.moreau@atelierlumiere.com',
      phone: '+91 98200 11440',
      passwordHash: devPasswordHash,
      role: UserRole.WORKER,
      profileImage: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=400&q=80',
      workerProfile: {
        create: {
          salonId: salon1.id,
          specialization: 'Master Colorist & Editorial Haircut Director',
          experience: 9,
          bio: 'Trained in Paris and Mumbai, Julian crafts effortless haircuts and sun-lit dimensional colour.',
          schedules: { create: DEFAULT_WORKER_SCHEDULES },
        },
      },
    },
    include: { workerProfile: true },
  });

  const worker2User = await prisma.user.upsert({
    where: { email: 'kavya.menon@atelierlumiere.com' },
    update: {},
    create: {
      name: 'Kavya Menon',
      email: 'kavya.menon@atelierlumiere.com',
      phone: '+91 98200 11441',
      passwordHash: devPasswordHash,
      role: UserRole.WORKER,
      profileImage: 'https://images.unsplash.com/photo-1580489944761-15a19d654956?w=400&q=80',
      workerProfile: {
        create: {
          salonId: salon1.id,
          specialization: 'Senior Hair Spa & Botanical Scalp Specialist',
          experience: 6,
          bio: 'Certified trichology and restorative hair spa therapist focusing on gloss & hydration.',
          schedules: { create: DEFAULT_WORKER_SCHEDULES },
        },
      },
    },
    include: { workerProfile: true },
  });

  const worker3User = await prisma.user.upsert({
    where: { email: 'vikram.rathore@maisonnoir.com' },
    update: {},
    create: {
      name: 'Vikram Rathore',
      email: 'vikram.rathore@maisonnoir.com',
      phone: '+91 98111 44556',
      passwordHash: devPasswordHash,
      role: UserRole.WORKER,
      profileImage: 'https://images.unsplash.com/photo-1519085360753-af0119f7cbe7?w=400&q=80',
      workerProfile: {
        create: {
          salonId: salon2.id,
          specialization: 'Lead Master Barber & Beard Architect',
          experience: 8,
          bio: 'Specialist in zero-line skin fades, precision beard sculpting, and hot towel shaves.',
          schedules: { create: DEFAULT_WORKER_SCHEDULES },
        },
      },
    },
    include: { workerProfile: true },
  });

  const worker4User = await prisma.user.upsert({
    where: { email: 'kenji.sato@kurostudio.in' },
    update: {},
    create: {
      name: 'Kenji Sato',
      email: 'kenji.sato@kurostudio.in',
      phone: '+91 98451 11220',
      passwordHash: devPasswordHash,
      role: UserRole.WORKER,
      profileImage: 'https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?w=400&q=80',
      workerProfile: {
        create: {
          salonId: salon3.id,
          specialization: 'Japanese Dry Cut & Hair Styling Specialist',
          experience: 10,
          bio: 'Precision dry-cutting architect creating weightless silhouettes tailored to face structure.',
          schedules: { create: DEFAULT_WORKER_SCHEDULES },
        },
      },
    },
    include: { workerProfile: true },
  });

  // Ensure worker schedules exist for pre-existing seeded workers
  for (const wp of [worker1User.workerProfile, worker2User.workerProfile, worker3User.workerProfile, worker4User.workerProfile]) {
    if (!wp) continue;
    const count = await prisma.workerSchedule.count({ where: { workerId: wp.id } });
    if (count === 0) {
      await prisma.workerSchedule.createMany({
        data: DEFAULT_WORKER_SCHEDULES.map((s) => ({ ...s, workerId: wp.id })),
      });
    }
  }

  // 6. Seed Services if empty
  const existingServices = await prisma.service.count();
  let haircutSalon1: { id: string; price: number; durationMinutes: number; name: string } | null = null;
  if (existingServices === 0) {
    const s1 = await prisma.service.create({
      data: {
        salonId: salon1.id,
        name: 'Signature Precision Haircut',
        category: 'Haircut & Styling',
        description: 'Consultation, relaxing wash, bespoke scissor/clipper cut, and blow-dry finish.',
        price: 1200,
        durationMinutes: 45,
        genderFocus: GenderFocus.UNISEX,
        image: 'https://images.unsplash.com/photo-1562322140-8baeececf3df?w=800&q=80',
      },
    });
    haircutSalon1 = s1;

    const s2 = await prisma.service.create({
      data: {
        salonId: salon1.id,
        name: 'Dimensional Balayage & Gloss',
        category: 'Hair Colouring',
        description: 'Hand-painted sunlit highlights paired with bond-building treatment and shine gloss.',
        price: 4800,
        durationMinutes: 120,
        genderFocus: GenderFocus.WOMEN,
        image: 'https://images.unsplash.com/photo-1522337360788-8b13dee7a37e?w=800&q=80',
      },
    });

    const s3 = await prisma.service.create({
      data: {
        salonId: salon1.id,
        name: 'Botanical Hair Spa Ritual',
        category: 'Hair Spa & Treatment',
        description: 'Deep scalp exfoliation, warm argan steam mask, and tension-relieving head massage.',
        price: 1800,
        durationMinutes: 60,
        genderFocus: GenderFocus.ALL,
        image: 'https://images.unsplash.com/photo-1570172619644-dfd03ed5d881?w=800&q=80',
      },
    });

    const s4 = await prisma.service.create({
      data: {
        salonId: salon2.id,
        name: 'Executive Skin Fade & Styling',
        category: 'Haircut & Styling',
        description: 'Razor-sharp fade transition, hot towel cleanse, and matte clay finish.',
        price: 850,
        durationMinutes: 30,
        genderFocus: GenderFocus.MEN,
        image: 'https://images.unsplash.com/photo-1621605815971-fbc98d665033?w=800&q=80',
      },
    });

    const s5 = await prisma.service.create({
      data: {
        salonId: salon2.id,
        name: 'Royal Beard Sculpt & Hot Towel Shave',
        category: 'Beard & Grooming',
        description: 'Precision beard line-up, eucalyptus steam towel, and soothing cedarwood balm.',
        price: 650,
        durationMinutes: 30,
        genderFocus: GenderFocus.MEN,
        image: 'https://images.unsplash.com/photo-1503951914875-452162b0f3f1?w=800&q=80',
      },
    });

    const s6 = await prisma.service.create({
      data: {
        salonId: salon2.id,
        name: 'Charcoal Detox Facial',
        category: 'Facial & Skin Care',
        description: 'Pore-refining activated binchotan charcoal cleanse with lymphatic massage.',
        price: 1500,
        durationMinutes: 45,
        genderFocus: GenderFocus.MEN,
        image: 'https://images.unsplash.com/photo-1570172619644-dfd03ed5d881?w=800&q=80',
      },
    });

    const s7 = await prisma.service.create({
      data: {
        salonId: salon3.id,
        name: 'Japanese Dry Haircut',
        category: 'Haircut & Styling',
        description: 'Micro-scissor dry carving tailored to natural hair growth patterns.',
        price: 1600,
        durationMinutes: 60,
        genderFocus: GenderFocus.UNISEX,
        image: 'https://images.unsplash.com/photo-1521590832167-7bcbfaa6381f?w=800&q=80',
      },
    });

    const s8 = await prisma.service.create({
      data: {
        salonId: salon3.id,
        name: 'Keratin Silk Smoothing & Styling',
        category: 'Hair Spa & Treatment',
        description: 'Frizz-taming amino keratin infusion with smooth editorial blowout.',
        price: 3500,
        durationMinutes: 90,
        genderFocus: GenderFocus.UNISEX,
        image: 'https://images.unsplash.com/photo-1560066984-138dadb4c035?w=800&q=80',
      },
    });

    // Map WorkerServices
    const w1 = worker1User.workerProfile!;
    const w2 = worker2User.workerProfile!;
    const w3 = worker3User.workerProfile!;
    const w4 = worker4User.workerProfile!;

    await prisma.workerService.createMany({
      data: [
        { workerId: w1.id, serviceId: s1.id },
        { workerId: w1.id, serviceId: s2.id },
        { workerId: w2.id, serviceId: s1.id },
        { workerId: w2.id, serviceId: s3.id },
        { workerId: w3.id, serviceId: s4.id },
        { workerId: w3.id, serviceId: s5.id },
        { workerId: w3.id, serviceId: s6.id },
        { workerId: w4.id, serviceId: s7.id },
        { workerId: w4.id, serviceId: s8.id },
      ],
    });
  } else {
    haircutSalon1 = await prisma.service.findFirst({ where: { salonId: salon1.id } });
  }

  // 7. Seed sample completed & upcoming bookings + reviews if none exist
  const bookingCount = await prisma.booking.count();
  if (bookingCount === 0 && haircutSalon1 && worker1User.workerProfile) {
    const yesterdayUtc = new Date(Date.now() - 24 * 60 * 60 * 1000);
    const yesterdayIst = utcToIstParts(yesterdayUtc).dateStr;
    const tomorrowUtc = new Date(Date.now() + 24 * 60 * 60 * 1000);
    const tomorrowIst = utcToIstParts(tomorrowUtc).dateStr;

    const completedBooking = await prisma.booking.create({
      data: {
        bookingCode: 'SH-2026-1001',
        customerId: customer1.id,
        salonId: salon1.id,
        workerId: worker1User.workerProfile.id,
        serviceId: haircutSalon1.id,
        serviceNameSnapshot: haircutSalon1.name,
        priceSnapshot: haircutSalon1.price,
        durationSnapshot: haircutSalon1.durationMinutes,
        bookingDate: yesterdayIst,
        startTimeLocal: '11:00',
        endTimeLocal: '11:45',
        startTimeUtc: istLocalToUtcDate(yesterdayIst, '11:00'),
        endTimeUtc: istLocalToUtcDate(yesterdayIst, '11:45'),
        timezone: 'Asia/Kolkata',
        status: BookingStatus.COMPLETED,
        completedAt: new Date(Date.now() - 20 * 60 * 60 * 1000),
      },
    });

    await prisma.booking.create({
      data: {
        bookingCode: 'SH-2026-1002',
        customerId: customer1.id,
        salonId: salon1.id,
        workerId: worker1User.workerProfile.id,
        serviceId: haircutSalon1.id,
        serviceNameSnapshot: haircutSalon1.name,
        priceSnapshot: haircutSalon1.price,
        durationSnapshot: haircutSalon1.durationMinutes,
        bookingDate: tomorrowIst,
        startTimeLocal: '15:00',
        endTimeLocal: '15:45',
        startTimeUtc: istLocalToUtcDate(tomorrowIst, '15:00'),
        endTimeUtc: istLocalToUtcDate(tomorrowIst, '15:45'),
        timezone: 'Asia/Kolkata',
        status: BookingStatus.ACCEPTED,
        notes: 'Prefer layered framing around cheekbones.',
      },
    });

    await prisma.review.create({
      data: {
        salonId: salon1.id,
        customerId: customer1.id,
        workerId: worker1User.workerProfile.id,
        bookingId: completedBooking.id,
        rating: 5,
        comment: 'Exceptional consultation and effortless precision cut. The studio ambiance is calm and punctual.',
      },
    });

    await prisma.salon.update({
      where: { id: salon1.id },
      data: { averageRating: 5.0, reviewCount: 1 },
    });
    await prisma.workerProfile.update({
      where: { id: worker1User.workerProfile.id },
      data: { averageRating: 5.0, reviewCount: 1 },
    });

    await prisma.notification.create({
      data: {
        userId: customer1.id,
        type: NotificationType.BOOKING_ACCEPTED,
        title: 'Appointment Confirmed',
        message: `Your booking at ${salon1.name} for ${tomorrowIst} at 15:00 IST has been accepted.`,
        salonId: salon1.id,
      },
    });
  }

  // 8. Seed Phase 3 Hairstyle Catalog (19 Men & Women Styles)
  for (const style of PHASE3_HAIRSTYLES_SEED) {
    await prisma.hairstyle.upsert({
      where: { slug: style.slug },
      update: {
        name: style.name,
        category: style.category,
        hairLength: style.hairLength,
        hairTexture: style.hairTexture,
        hairType: style.hairType,
        maintenance: style.maintenance,
        faceShapes: style.faceShapes,
        description: style.description,
        stylingTips: style.stylingTips,
        matchingServiceKeywords: style.matchingServiceKeywords,
        previewImage: style.previewImage,
      },
      create: style,
    });
  }

  // 9. Seed Phase 3 Marketplace Grooming Products
  const existingProductCount = await prisma.product.count();
  if (existingProductCount === 0) {
    const productRows = buildPhase3ProductsSeed({
      salon1Id: salon1.id,
      salon2Id: salon2.id,
      salon3Id: salon3.id,
    });
    await prisma.product.createMany({ data: productRows });
  }

  // 10. Seed initial AdminActivity audit trail if empty
  const activityCount = await prisma.adminActivity.count();
  if (activityCount === 0) {
    await prisma.adminActivity.createMany({
      data: [
        {
          adminId: admin.id,
          action: 'SALON_APPROVED',
          description: `Approved salons "${salon1.name}", "${salon2.name}", and "${salon3.name}".`,
        },
        {
          adminId: admin.id,
          action: 'SYSTEM_SEEDED',
          description: `Initialized Phase 2 & Phase 3 seed with verified salons, services, hairstyles, products, worker schedules, and sample bookings (${customer1.email}, ${customer2.email}).`,
        },
      ],
    });
  }

  console.log('StyleHub Phase 2 & Phase 3 database seeded successfully.');
  console.log(`Admin login: ${adminEmail}`);
}

main()
  .catch((e) => {
    console.error('Failed to seed database:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
