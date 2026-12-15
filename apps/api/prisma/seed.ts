import { PrismaClient, UserRole, VerificationStatus, DayOfWeek } from '@prisma/client';
import * as argon2 from 'argon2';

const prisma = new PrismaClient();

const DEFAULT_HOURS = [
  { dayOfWeek: DayOfWeek.MONDAY, openingTime: '09:30', closingTime: '20:00', isClosed: false },
  { dayOfWeek: DayOfWeek.TUESDAY, openingTime: '09:30', closingTime: '20:00', isClosed: false },
  { dayOfWeek: DayOfWeek.WEDNESDAY, openingTime: '09:30', closingTime: '20:00', isClosed: false },
  { dayOfWeek: DayOfWeek.THURSDAY, openingTime: '09:30', closingTime: '21:00', isClosed: false },
  { dayOfWeek: DayOfWeek.FRIDAY, openingTime: '09:30', closingTime: '21:00', isClosed: false },
  { dayOfWeek: DayOfWeek.SATURDAY, openingTime: '09:00', closingTime: '20:00', isClosed: false },
  { dayOfWeek: DayOfWeek.SUNDAY, openingTime: '10:00', closingTime: '18:00', isClosed: true },
];

async function main() {
  const adminEmail = process.env.SEED_ADMIN_EMAIL || 'admin@stylehub.dev';
  const adminPassword = process.env.SEED_ADMIN_PASSWORD || 'ChangeMeAdmin123!';
  const adminName = process.env.SEED_ADMIN_NAME || 'StyleHub Administrator';

  const devPasswordHash = await argon2.hash('StyleHub123!');
  const adminPasswordHash = await argon2.hash(adminPassword);

  // 1. Seed Admin (Controlled process - never exposed via public registration)
  const admin = await prisma.user.upsert({
    where: { email: adminEmail },
    update: { name: adminName, role: UserRole.ADMIN, isActive: true },
    create: {
      name: adminName,
      email: adminEmail,
      phone: '+1 555 010 0001',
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
      name: 'Claire Bennett',
      email: 'claire.bennett@example.com',
      phone: '+1 555 210 4412',
      passwordHash: devPasswordHash,
      role: UserRole.CUSTOMER,
      profileImage: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=400&q=80',
      customerProfile: {
        create: {
          address: '742 Madison Avenue, Apt 4B',
          city: 'New York',
          state: 'NY',
          postalCode: '10065',
          latitude: 40.7678,
          longitude: -73.9688,
        },
      },
    },
  });

  // 3. Seed Salon Owners & Salons
  const owner1 = await prisma.user.upsert({
    where: { email: 'elena.rodriguez@atelierlumiere.com' },
    update: {},
    create: {
      name: 'Elena Rodriguez',
      email: 'elena.rodriguez@atelierlumiere.com',
      phone: '+1 555 390 1122',
      passwordHash: devPasswordHash,
      role: UserRole.SALON_OWNER,
      profileImage: 'https://images.unsplash.com/photo-1580489944761-15a19d654956?w=400&q=80',
    },
  });

  const owner2 = await prisma.user.upsert({
    where: { email: 'marcus.chen@maisonnoir.com' },
    update: {},
    create: {
      name: 'Marcus Chen',
      email: 'marcus.chen@maisonnoir.com',
      phone: '+1 555 480 9981',
      passwordHash: devPasswordHash,
      role: UserRole.SALON_OWNER,
      profileImage: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=400&q=80',
    },
  });

  const existingSalon1 = await prisma.salon.findFirst({
    where: { ownerId: owner1.id, name: 'Atelier Lumière SoHo' },
  });

  const salon1 =
    existingSalon1 ??
    (await prisma.salon.create({
      data: {
        ownerId: owner1.id,
        name: 'Atelier Lumière SoHo',
        email: 'concierge@atelierlumiere.com',
        phone: '+1 555 390 1100',
        description:
          'An architectural hair, color, and botanical scalp ritual sanctuary in the heart of SoHo. Specializing in bespoke dimensional balayage and precision editorial cuts.',
        category: 'Hair & Styling Studio',
        logo: 'https://images.unsplash.com/photo-1522337360788-8b13dee7a37e?w=300&q=80',
        coverImage: 'https://images.unsplash.com/photo-1560066984-138dadb4c035?w=1200&q=80',
        address: '128 Mercer Street, Suite 2F',
        city: 'New York',
        state: 'NY',
        postalCode: '10012',
        latitude: 40.7243,
        longitude: -73.9988,
        verificationStatus: VerificationStatus.APPROVED,
        workingHours: {
          create: DEFAULT_HOURS,
        },
      },
    }));

  const existingSalon2 = await prisma.salon.findFirst({
    where: { ownerId: owner2.id, name: 'Maison Noir Grooming & Spa' },
  });

  if (!existingSalon2) {
    await prisma.salon.create({
      data: {
        ownerId: owner2.id,
        name: 'Maison Noir Grooming & Spa',
        email: 'hello@maisonnoir.com',
        phone: '+1 555 480 9900',
        description:
          'Modern bespoke grooming, hot-towel rituals, and restorative facial aesthetics crafted for discerning clientele.',
        category: 'Barbershop & Grooming',
        logo: 'https://images.unsplash.com/photo-1585747860715-2ba37e788b70?w=300&q=80',
        coverImage: 'https://images.unsplash.com/photo-1503951914875-452162b0f3f1?w=1200&q=80',
        address: '890 Abbot Kinney Blvd',
        city: 'Los Angeles',
        state: 'CA',
        postalCode: '90291',
        latitude: 33.9908,
        longitude: -118.4695,
        verificationStatus: VerificationStatus.PENDING,
        workingHours: {
          create: DEFAULT_HOURS,
        },
      },
    });
  }

  // 4. Seed Salon Workers linked to salon1
  const workerUser = await prisma.user.upsert({
    where: { email: 'julian.moreau@atelierlumiere.com' },
    update: {},
    create: {
      name: 'Julian Moreau',
      email: 'julian.moreau@atelierlumiere.com',
      phone: '+1 555 390 1144',
      passwordHash: devPasswordHash,
      role: UserRole.WORKER,
      profileImage: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=400&q=80',
      workerProfile: {
        create: {
          salonId: salon1.id,
          specialization: 'Master Colorist & Balayage Director',
          experience: 9,
          bio: 'Trained in Paris and New York, Julian crafts effortless sun-lit color and restorative gloss treatments tailored to natural hair movement.',
        },
      },
    },
  });

  // 5. Seed initial AdminActivity audit trail if empty
  const activityCount = await prisma.adminActivity.count();
  if (activityCount === 0) {
    await prisma.adminActivity.createMany({
      data: [
        {
          adminId: admin.id,
          action: 'SALON_APPROVED',
          description: `Approved salon "${salon1.name}" after verifying business details and studio imagery.`,
        },
        {
          adminId: admin.id,
          action: 'SYSTEM_SEEDED',
          description: `Initialized Phase 1 development seed with sample customer (${customer1.email}) and stylist (${workerUser.email}).`,
        },
      ],
    });
  }

  console.log('StyleHub database seeded successfully.');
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
