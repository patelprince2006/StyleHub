# StyleHub — Smart Salon Management & Booking Platform (Phase 1)

StyleHub is a monorepo full-stack platform connecting **Customers**, **Salon Owners**, **Salon Workers (Stylists)**, and **Administrators**. Phase 1 establishes the core architecture, editorial UI/UX, PostgreSQL/Prisma schema & migrations, JWT + refresh-token authentication, Role-Based Access Control (RBAC), salon registration & verification workflow, and role-specific dashboards.

---

## Architecture & Monorepo Structure

```text
SalonHub/
├── apps/
│   ├── api/                 # NestJS REST API (JWT, RBAC, Prisma, Swagger, Cloudinary, Redis-ready)
│   │   ├── prisma/          # schema.prisma, SQL migrations, seed.ts
│   │   ├── src/             # Auth, Users, Salons, Workers, Admin, Uploads, Contact, Health
│   │   └── test/            # Jest + Supertest RBAC & API integration tests
│   └── web/                 # Next.js 15 App Router frontend (Tailwind CSS, Radix UI, RHF + Zod, TanStack Query)
│       ├── src/app/         # Public pages & role-protected dashboards
│       └── tests/           # Frontend smoke tests
├── packages/
│   └── shared/              # @stylehub/shared — Shared TypeScript DTOs, enums, and Zod validation schemas
├── docker-compose.yml       # PostgreSQL 16, Redis 7, API, and Web services
├── .env.example             # Environment variable template (never commit .env)
└── package.json             # npm workspaces root configuration
```

---

## Technology Stack

- **Frontend:** Next.js 15 (App Router), React 19, TypeScript, Tailwind CSS, Radix UI primitives (`shadcn/ui` patterns), Lucide React, React Hook Form, Zod, TanStack Query
- **Backend:** Node.js, NestJS 11, TypeScript, REST API, Passport JWT, Argon2 password hashing, Helmet, Swagger (`@nestjs/swagger`)
- **Database:** PostgreSQL, Prisma ORM, normalized relational schema & migrations
- **Infrastructure & Integrations:** Cloudinary image uploads, Redis caching preparation (`ioredis`), Docker & Docker Compose

---

## Prerequisites

- **Node.js** `>= 20.0.0` and **npm** `>= 10.0.0`
- **PostgreSQL** `>= 15` (local instance or via Docker)
- **Redis** `>= 7` (optional in Phase 1; set `REDIS_ENABLED=false` for standby pass-through mode)

---

## Installation & Local Setup

### 1. Install Dependencies

```bash
npm install
```

### 2. Configure Environment Variables

Copy `.env.example` to `.env` at the repository root (and optionally `apps/api/.env` / `apps/web/.env.local`) and fill in your local values:

```bash
cp .env.example .env
```

Required variables:
- `DATABASE_URL` — PostgreSQL connection string (e.g., `postgresql://stylehub:your_password@localhost:5432/stylehub_db?schema=public`)
- `JWT_ACCESS_SECRET` & `JWT_REFRESH_SECRET` — Strong random secrets (at least 16–32+ chars)
- `NEXT_PUBLIC_API_URL` — Backend API base URL (default: `http://localhost:4000/api`)
- `CLOUDINARY_*` — Optional in dev; required for file uploads via `/api/uploads/image` (forms also accept direct `https://` image URLs)

### 3. Build Shared Package & Run Database Migrations

```bash
npm run build:shared
npm run prisma:generate
npm run prisma:migrate
```

### 4. Seed Development Data (Admin + Sample Users/Salons)

```bash
npm run prisma:seed
```

Default seeded development accounts (configured via `SEED_ADMIN_EMAIL` / `SEED_ADMIN_PASSWORD` in `.env` and `apps/api/prisma/seed.ts`):
- **Admin:** value of `SEED_ADMIN_EMAIL` (default `admin@stylehub.dev`) / `SEED_ADMIN_PASSWORD`
- **Customer:** `claire.bennett@example.com` / `StyleHub123!`
- **Salon Owner (Approved Salon):** `elena.rodriguez@atelierlumiere.com` / `StyleHub123!`
- **Salon Owner (Pending Salon):** `marcus.chen@maisonnoir.com` / `StyleHub123!`
- **Salon Worker:** `julian.moreau@atelierlumiere.com` / `StyleHub123!`

> **Security Note:** Public registration (`POST /api/auth/register`) only permits `CUSTOMER` and `SALON_OWNER` roles. `ADMIN` accounts can only be provisioned via controlled seeding, and `WORKER` accounts can only be provisioned by an authenticated `SALON_OWNER` for their own salon.

### 5. Start Development Servers

Run both backend (`:4000`) and frontend (`:3000`) concurrently:

```bash
npm run dev
```

Or run individually:

```bash
npm run dev:api
npm run dev:web
```

- **Frontend:** `http://localhost:3000`
- **Backend API:** `http://localhost:4000/api`
- **Swagger API Documentation:** `http://localhost:4000/api/docs`

---

## Docker Setup

To run PostgreSQL, Redis, the NestJS API, and the Next.js Web app together:

```bash
docker compose up --build
```

---

## API Overview

All endpoints are prefixed with `/api` and documented interactively in Swagger at `/api/docs`.

- **Authentication:** `POST /auth/register`, `POST /auth/login`, `POST /auth/refresh`, `POST /auth/logout`, `GET /auth/me`
- **Users:** `GET /users/profile`, `PATCH /users/profile`
- **Salons:** `POST /salons`, `GET /salons/my`, `GET /salons/:id`, `PATCH /salons/:id`
- **Workers:** `POST /workers`, `GET /workers/my-salon`, `PATCH /workers/:id`
- **Admin:** `GET /admin/dashboard`, `GET /admin/salons`, `GET /admin/users`, `PATCH /admin/salons/:id/approve`, `PATCH /admin/salons/:id/reject`, `PATCH /admin/salons/:id/suspend`, `PATCH /admin/users/:id/status`
- **Uploads & Public:** `POST /uploads/image`, `POST /contact`, `GET /health`

---

## Running Tests & Verification

Run all workspace test suites (`@stylehub/shared`, `@stylehub/api`, and `@stylehub/web`):

```bash
npm test
```

Individual test commands:

```bash
npm run test -w @stylehub/shared
npm run test -w @stylehub/api
npm run test -w @stylehub/web
```

Type-check and build all workspaces:

```bash
npm run lint
npm run build
```

---

## Phase Roadmap (Scope Discipline)

- **Phase 1 (Implemented):** Monorepo architecture, PostgreSQL/Prisma schema & migrations, JWT + refresh token rotation, RBAC guards, public landing/about/contact/auth pages, salon registration & admin verification workflow, Cloudinary/Redis architecture, and Customer/Owner/Worker/Admin dashboards.
- **Phase 2 (Prepared):** Nearby salon discovery, Google Maps integration, services & pricing, worker schedules, and appointment booking.
- **Phase 3 (Prepared):** Reviews, product marketplace, shopping cart, Razorpay payments, and notifications.
- **Phase 4–5 (Prepared):** AI face-shape detection, hairstyle generation, recommendation engine, analytics, and loyalty programs.
