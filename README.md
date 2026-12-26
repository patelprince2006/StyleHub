# StyleHub — Smart Salon Management, Booking & AI Style Platform (Phase 1, 2 & 3)

StyleHub is a monorepo full-stack SaaS platform connecting **Customers**, **Salon Owners**, **Salon Workers (Stylists)**, and **Administrators**.

- **Phase 1:** Core monorepo architecture, editorial UI/UX (with Light & Dark modes), PostgreSQL/Prisma schema & migrations, JWT + refresh-token rotation, Role-Based Access Control (RBAC), salon registration & admin verification workflow, and role-based dashboards.
- **Phase 2:** Salon discovery & geolocation (`GET /salons`, `GET /salons/nearby` with PostGIS / Haversine fallback, List + Interactive Map views, Google Maps directions), live salon open/closed & holiday controls, services & pricing catalog, worker schedules/breaks/leave management, real-time `Asia/Kolkata` IST slot availability engine, transactional appointment booking with serializable double-booking prevention, customer/owner/worker booking management, verified reviews & ratings, favorite salons, and real-time Socket.IO (+ optional FCM device token) notifications.
- **Phase 3 (AI Style Studio & Marketplace):** Dedicated Python **FastAPI** AI microservice (`ai-service/`), Virtual Hairstyle Try-On with async job status tracking (Replicate / Hugging Face external model integration + clearly labelled Local CV Preview fallback mode), Face Shape Analysis & Landmark overlay visualization with manual correction and cosmetic disclaimers, Personalized Hairstyle & Weighted Salon Recommendations backed by PostgreSQL & live availability, StyleHub AI Assistant grounded on real DB salons & stocked Products (`CartItem`, `ProductOrder`, Buy Now), private `My AI Styles` lookbook & one-click deletion, and direct AI-to-Booking integration storing selected hairstyle references.

---

## Architecture & Monorepo Structure

```text
SalonHub/
├── ai-service/              # Python 3.10+ FastAPI AI Microservice (MediaPipe/OpenCV CV, Async Try-On, Weighted Scorer, Chatbot)
│   ├── app/                 # main.py, config.py, routes/, services/, schemas/, models/, utils/
│   ├── tests/               # pytest integration & privacy/validation suite
│   └── requirements.txt
├── apps/
│   ├── api/                 # NestJS 11 REST + Socket.IO API (JWT, RBAC, Prisma, Swagger, Throttler, Cloudinary, AI & Products)
│   │   ├── prisma/          # schema.prisma, SQL migrations, seed.ts & phase3-seed-data.ts
│   │   ├── src/             # Auth, Users, Salons, Workers, Services, Availability, Bookings, Reviews, Notifications, Favorites, Products, Ai, Admin, Uploads
│   │   └── test/            # Jest + Supertest RBAC, Phase 2 booking & Phase 3 AI/Product integration specs
│   └── web/                 # Next.js 15 App Router frontend (Tailwind CSS, Radix UI, RHF + Zod, TanStack Query, Socket.IO Client)
│       ├── src/app/         # Home, /salons, /salons/[id], /book, /ai-studio/* (6 pages), Role Dashboards
│       └── tests/           # Frontend smoke tests
├── packages/
│   └── shared/              # @stylehub/shared — Shared TypeScript DTOs, enums, Zod schemas, and IST timezone utilities
├── docker-compose.yml       # PostgreSQL 16, Redis 7, API, and Web services
├── .env.example             # Environment variable template (never commit .env)
└── package.json             # npm workspaces root configuration
```

---

## Technology Stack

- **Frontend:** Next.js 15 (App Router), React 19, TypeScript, Tailwind CSS, Radix UI primitives (`shadcn/ui` patterns), Lucide React, React Hook Form, Zod, TanStack Query, Socket.IO Client
- **Backend:** Node.js, NestJS 11, TypeScript, REST API, Socket.IO (`/notifications`), Passport JWT, Argon2 password hashing, Helmet, `@nestjs/throttler`, Swagger (`@nestjs/swagger`)
- **AI Microservice:** Python 3.10+, FastAPI, Uvicorn, Pydantic v2, MediaPipe FaceMesh / OpenCV / Pillow / NumPy, Replicate / Hugging Face / OpenAI HTTP connectors
- **Database:** PostgreSQL (`>= 15`, optional PostGIS extension for `ST_DistanceSphere` geospatial queries with automatic Haversine fallback), Prisma ORM
- **Infrastructure & Integrations:** Cloudinary image uploads, Google Maps JavaScript API & Directions links, Firebase Cloud Messaging (device token registration + delivery hook), Redis (`ioredis` standby/queue-ready), Docker & Docker Compose

---

## Prerequisites

- **Node.js** `>= 20.0.0` and **npm** `>= 10.0.0`
- **Python** `3.10`–`3.12` (recommended for MediaPipe & FastAPI microservice)
- **PostgreSQL** `>= 15` (local instance or via Docker; PostGIS recommended if using native geospatial radius queries)
- **Redis** `>= 7` (optional; set `REDIS_ENABLED=false` for standby pass-through mode)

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

#### Environment Variables Reference

| Variable | Required | Default / Example | Purpose |
| --- | --- | --- | --- |
| `NODE_ENV` | Yes | `development` | Runtime environment (`development` / `production`) |
| `APP_NAME` | No | `StyleHub` | Application display name |
| `APP_TIMEZONE` | Yes | `Asia/Kolkata` | Canonical salon scheduling timezone (IST) |
| `DATABASE_URL` | Yes | `postgresql://stylehub:...@localhost:5432/stylehub_db?schema=public` | PostgreSQL connection string |
| `REDIS_URL` | No | `redis://localhost:6379` | Redis connection URI |
| `REDIS_ENABLED` | No | `false` | Set `true` when Redis is active |
| `JWT_ACCESS_SECRET` | Yes | Min 32-char random secret | Signs JWT access tokens |
| `JWT_REFRESH_SECRET` | Yes | Min 32-char random secret | Signs JWT refresh tokens |
| `JWT_ACCESS_EXPIRES_IN` | No | `15m` | Access token TTL |
| `JWT_REFRESH_EXPIRES_IN` | No | `7d` | Refresh token TTL |
| `PORT` | No | `4000` | NestJS HTTP + Socket.IO server port |
| `CORS_ORIGIN` | Yes | `http://localhost:3000` | Allowed frontend origin(s) for REST & Socket.IO |
| `NEXT_PUBLIC_API_URL` | Yes | `http://localhost:4000/api` | Public REST API base URL for Next.js |
| `NEXT_PUBLIC_SOCKET_URL` | Yes | `http://localhost:4000` | Public Socket.IO server base URL |
| `NEXT_PUBLIC_APP_URL` | Yes | `http://localhost:3000` | Public frontend base URL |
| `NEXT_PUBLIC_GOOGLE_MAPS_API_KEY` | Optional | `""` | Google Maps JS API key for interactive discovery map |
| `GOOGLE_MAPS_API_KEY` | Optional | `""` | Server-side Google Maps API key |
| `FIREBASE_PROJECT_ID` | Optional | `""` | Firebase project ID for FCM push notifications |
| `FIREBASE_CLIENT_EMAIL` | Optional | `""` | Firebase service account email |
| `FIREBASE_PRIVATE_KEY` | Optional | `""` | Firebase private key |
| `CLOUDINARY_CLOUD_NAME` | Optional | `your_cloud_name` | Cloudinary cloud name for image uploads |
| `CLOUDINARY_API_KEY` | Optional | `your_api_key` | Cloudinary API key |
| `CLOUDINARY_API_SECRET` | Optional | `your_api_secret` | Cloudinary API secret |
| `CLOUDINARY_FOLDER` | No | `stylehub` | Root Cloudinary asset folder |
| `PRIVATE_UPLOAD_STORAGE` | No | `cloudinary` | Use `database` for private AI and support uploads in PostgreSQL |
| `PRIVATE_UPLOAD_BUDGET_MB` | No | `100` | Total budget in MiB for private image bytes in PostgreSQL |
| `SEED_ADMIN_EMAIL` | Dev Seed | `admin@stylehub.dev` | Seeded administrator email |
| `SEED_ADMIN_PASSWORD` | Dev Seed | `ChangeMeAdmin123!` | Seeded administrator password |
| `SEED_ADMIN_NAME` | Dev Seed | `StyleHub Administrator` | Seeded administrator name |

### 3. Build Shared Package & Database Setup

Build `@stylehub/shared` before running API or web builds, then generate Prisma client and apply migrations:

```bash
npm run build:shared
npm run prisma:generate
npm run prisma:migrate
```

For production deployments, apply existing migrations non-interactively:

```bash
npx prisma migrate deploy --schema apps/api/prisma/schema.prisma
```

*(Optional)* Enable PostGIS in PostgreSQL if your host supports extensions:

```sql
CREATE EXTENSION IF NOT EXISTS postgis;
```

> If PostGIS is not installed, `GET /api/salons` and `GET /api/salons/nearby` automatically fall back to exact Haversine distance calculation in application code.

### 4. Seed Development Data

```bash
npm run prisma:seed
```

Seeded accounts created by `apps/api/prisma/seed.ts`:
- **Admin:** value of `SEED_ADMIN_EMAIL` (default `admin@stylehub.dev`) / `SEED_ADMIN_PASSWORD`
- **Customer:** `claire.bennett@example.com` / `StyleHub123!`
- **Salon Owner 1 (Approved — Mumbai & Bengaluru salons):** `elena.rodriguez@atelierlumiere.com` / `StyleHub123!`
- **Salon Owner 2 (Pending Verification):** `marcus.chen@maisonnoir.com` / `StyleHub123!`
- **Salon Workers:** `julian.moreau@atelierlumiere.com`, `aarav.kapoor@atelierlumiere.com`, `meera.nair@atelierlumiere.com` / `StyleHub123!`

> **Security Note:** Public registration (`POST /api/auth/register`) only permits `CUSTOMER` and `SALON_OWNER` roles. `ADMIN` accounts are provisioned via controlled seeding, and `WORKER` accounts are provisioned by an authenticated `SALON_OWNER` for their own salon.

### 5. Development Commands

Run both backend (`:4000`) and frontend (`:3000`) concurrently:

```bash
npm run dev
```

Or run workspace commands individually:

```bash
npm run dev:api
npm run dev:web
npm run build:shared
```

- **Frontend:** `http://localhost:3000`
- **Backend API:** `http://localhost:4000/api`
- **Socket.IO Namespace:** `http://localhost:4000/notifications`
- **Swagger API Documentation:** `http://localhost:4000/api/docs`

---

## API Documentation

REST endpoints use the `/api` prefix. Swagger is available locally at `/api/docs`.

### Production security and rollout

- Set `NODE_ENV=production` on Nest. Use distinct, independently generated `JWT_ACCESS_SECRET` and `JWT_REFRESH_SECRET` values of at least 32 characters each. The development placeholders are rejected. Rotating these values invalidates existing sessions.
- Set the same explicit `AI_SERVICE_API_KEY` on Nest and FastAPI. The documented local key is rejected in production. Set `ENV=production` or `NODE_ENV=production` on FastAPI. Protected routes reject unconfigured credentials and the service omits OpenAPI, Swagger UI and ReDoc. Nest docs require an explicit `SWAGGER_ENABLED=true` in production.
- Set `WEB_APP_URL` to the deployed web frontend to redirect `GET /` from the API. Leave it unset to omit this redirect. Keep it separate from the API origin. Nest trusts one proxy hop in production. Restrict direct access to the origin and verify that the proxy controls the rightmost forwarded address. Verify the client IP on the web rewrite path as well as direct API traffic to avoid shared IP limits.
- With `REDIS_ENABLED=true`, set `REDIS_URL` to the shared Redis instance. Throttled requests return 503 when storage is unavailable. With Redis disabled, Nest keeps counters per process. Each client IP gets 10 login, 5 registration, 30 refresh, 5 contact and 15 image upload requests per route per minute. Exceeding a limit returns 429.

#### Private media

Deploy the web and API changes together. Update cached clients before accepting evidence. Public avatars and gallery images must never be used for sensitive content. New clients use `POST /api/uploads/private/ai-styles` or `POST /api/uploads/private/support-evidence` so an older API cannot store the file in a public folder. The authenticated `POST /api/uploads/image` also accepts those private folder names. Unknown folders are rejected. Configure Cloudinary credentials and keep `CLOUDINARY_FOLDER` stable.

Store the returned private `publicId` reference, never the temporary URL. For AI styles only the uploader can renew access with `GET /api/uploads/ai-style?ref=...`. For support, send the reference as `image` when creating a ticket or replying. Only the uploader can attach it. The ticket customer, relevant salon owner and administrators can request a new link at `GET /api/support/messages/:messageId/attachment`. Signed links are bearer credentials valid for two minutes. Do not log or persist them.

For PostgreSQL storage, run `npm run prisma:migrate:deploy -w @stylehub/api` before enabling `PRIVATE_UPLOAD_STORAGE=database` on the API. Cloudinary credentials are only needed for public uploads and existing Cloudinary references in this mode. New private uploads have a `db-` filename prefix. The same authorized endpoints return a data URL inside a private, non-cacheable response. Treat it as the full photo. The web client hides the preview after two minutes. There is no public download route. Existing Cloudinary references continue to use signed links.

The database budget covers the raw contents of the `PrivateImage` table. Allow additional space for indexes, other data and backups. Uploads over budget fail with 503. Rows are removed when the uploader is deleted. Monitor storage, including unattached uploads. AI history saved directly as inline images remains in the existing user-scoped history tables.

Previously public Cloudinary objects remain public until migrated. Inventory legacy support message URLs and AI images, re-upload them as authenticated assets under the original author, update stored references, verify access and retire the old public copies including cached delivery URLs. The API hides legacy support links and rejects new public URL attachments. This release does not remove existing files.

### Authentication & Users
- `POST /auth/register` — Register Customer or Salon Owner
- `POST /auth/login` — Authenticate and issue access + refresh tokens
- `POST /auth/refresh` — Rotate refresh token
- `POST /auth/logout` — Revoke refresh token
- `GET /auth/me` — Current authenticated user profile
- `GET /users/profile` | `PATCH /users/profile` — Read or update own profile

### Salons & Discovery
- `GET /salons` — Public salon discovery with filters (`search`, `city`, `category`, `genderFocus`, `minRating`, `maxPrice`, `openNow`, `availableNow`, `haircutSpecialist`, `lat`, `lng`, `radiusKm`, `sort=nearest|rating|price|popular`, `page`, `limit`)
- `GET /salons/nearby` — Nearby approved salons sorted by distance (`lat`, `lng`, `radiusKm`)
- `GET /salons/:id` — Detailed public salon profile (hours, services, workers, reviews, open/closed status)
- `POST /salons` | `GET /salons/my` | `PATCH /salons/:id` — Owner salon creation & profile/hours management
- `PATCH /salons/:id/status` — Owner live operational status (`OPEN`, `CLOSED`, `TEMPORARILY_CLOSED`, temporary close message, slot duration & buffer)

### Services
- `GET /services/popular` — Popular active services across approved salons
- `GET /salons/:id/services` — List services for a salon
- `POST /salons/:id/services` — Owner creates a service
- `PATCH /services/:id` | `DELETE /services/:id` — Owner updates or removes/deactivates a service
- `PUT /services/:id/workers` — Assign stylists to a service

### Workers, Schedules & Leave
- `GET /salons/:id/workers` — Public worker roster for an approved salon (with ratings & assigned services)
- `POST /workers` / `POST /salons/:id/workers` — Owner creates a scoped worker account + default weekly schedule
- `GET /workers/my-salon` — Scoped worker/owner listing (`SALON_OWNER` or `WORKER`)
- `PATCH /workers/:id` | `DELETE /workers/:id` — Update or deactivate/remove worker
- `PUT /workers/:id/services` — Assign offered services to a worker
- `GET /workers/:id/schedule` | `PUT /workers/:id/schedule` — Manage daily shift windows & lunch breaks
- `POST /workers/:id/leaves` | `DELETE /workers/:id/leaves/:leaveId` — Block off stylist leave dates

### Availability & Holidays
- `GET /salons/:id/availability` — Compute live bookable IST slots (`date=YYYY-MM-DD`, optional `serviceId`, `workerId`), factoring salon hours, holidays, worker schedules/leaves, breaks, service duration, buffer, and existing bookings
- `GET /salons/:id/holidays` | `POST /salons/:id/holidays` | `DELETE /salons/:id/holidays/:holidayId` — Configure holidays or special hours

### Bookings (Double-Booking Protected)
- `POST /bookings` — Customer creates a booking (`PENDING`, price/duration derived strictly server-side, `Serializable` transaction overlap guard, supports "Any Available Worker")
- `GET /bookings/my` — Customer, Worker, or Owner scoped booking history
- `GET /bookings/salon/:salonId` — Owner/Worker salon booking queue with status/date filters
- `GET /bookings/salon/:salonId/overview` — Live database metrics (today count, pending, accepted, completed, cancelled, daily earnings, 7-day breakdown)
- `GET /bookings/:id` — Authorized booking details
- `PATCH /bookings/:id/accept` — Owner/Worker accepts `PENDING` booking
- `PATCH /bookings/:id/reject` — Owner/Worker declines `PENDING` booking with optional reason
- `PATCH /bookings/:id/cancel` — Customer cancels (enforcing salon cancellation policy window) or Owner/Worker cancels
- `PATCH /bookings/:id/reschedule` — Atomic transactional reschedule to a validated open slot
- `PATCH /bookings/:id/complete` — Owner/Worker marks `ACCEPTED` booking as `COMPLETED`

### Reviews, Favorites & Notifications
- `GET /salons/:id/reviews` | `POST /salons/:id/reviews` — Read salon reviews & submit verified customer review (updates salon & worker aggregate ratings)
- `GET /favorites` | `POST /favorites/:salonId` | `DELETE /favorites/:salonId` — Manage customer favorite salons
- `GET /notifications` | `GET /notifications/unread-count` | `PATCH /notifications/:id/read` | `PATCH /notifications/read-all` — In-app notification center
- `POST /notifications/device-token` — Register FCM push token
- **Socket.IO (`/notifications` namespace):** Authenticates via Bearer JWT (`auth.token`), joins `user:<userId>` and `salon:<salonId>` rooms, and emits `notification:new` & `booking:updated` events in real time.

### Admin, Uploads & System
- `GET /admin/dashboard` | `GET /admin/salons` | `GET /admin/users` | `PATCH /admin/salons/:id/approve|reject|suspend` | `PATCH /admin/users/:id/status`
- `POST /uploads/image` (`avatars`, `salons/logos`, `salons/covers`, `salons/gallery`, `services`, `ai-styles`)
- `POST /contact` | `GET /health`

### Phase 3: AI Style Studio & Product Marketplace (NestJS + FastAPI)
- **Capabilities & Catalog:** `GET /api/ai/capabilities` (reports FastAPI health & real vs demo providers), `GET /api/ai/hairstyles` (19 Men & Women cuts with attribute filters)
- **Face Shape Analysis:** `POST /api/ai/face-analysis` (JWT + explicit consent + portrait validation -> FastAPI `/ai/analyze-face`), `GET /api/ai/face-analysis/my`, `PATCH /api/ai/face-analysis/:id`, `DELETE /api/ai/face-analysis/:id`
- **Virtual Hairstyle Try-On:** `POST /api/ai/try-on` -> FastAPI async job `/ai/try-on`, `GET /api/ai/try-on/jobs/:jobId`
- **Recommendations:** `POST /api/ai/recommendations/hairstyles`, `POST /api/ai/recommendations/salons` (weighted scoring over real DB salons, ratings, distance, live slots, prices)
- **My AI Styles History:** `GET /api/ai/styles`, `POST /api/ai/styles/save`, `PATCH /api/ai/styles/:id/favorite`, `DELETE /api/ai/styles/:id`
- **AI Haircare Assistant:** `POST /api/ai/chat`, `GET /api/ai/chats`, `GET /api/ai/chats/:chatId`, `DELETE /api/ai/chats/:chatId`
- **Products & Cart:** `GET /api/products`, `GET /api/products/:id`, `GET|POST /api/products/cart`, `PATCH|DELETE /api/products/cart/:itemId`, `POST /api/products/cart/checkout`, `POST /api/products/buy-now`, `GET /api/products/orders/my`

---

## Python AI Service Setup & Configuration

Start the FastAPI AI service alongside NestJS & Next.js:

```bash
cd ai-service
python -m venv .venv
# Windows: .venv\Scripts\activate  |  macOS/Linux: source .venv/bin/activate
pip install -r requirements.txt
uvicorn app.main:app --host 0.0.0.0 --port 8000 --reload
```

External AI credentials (configured via `.env` or environment variables):
- `AI_SERVICE_API_KEY` — Shared secret header (`X-AI-Service-Key`) securing NestJS <-> FastAPI communication
- `REPLICATE_API_TOKEN` / `HUGGINGFACE_API_TOKEN` — Enables generative virtual hairstyle try-on APIs; when unset, **Local CV Preview Mode (`isDemoMode=true`)** is clearly labelled in the UI
- `OPENAI_API_KEY` — Enables LLM synthesis for **StyleHub AI Assistant** grounded strictly in verified DB products/salons; falls back cleanly to `grounded_assistant_demo` when unset

---

## Testing & Verification

Run all Node.js workspace tests (`@stylehub/shared`, `@stylehub/api`, `@stylehub/web`):

```bash
npm test
```

Run Python FastAPI AI service tests (`ai-service`):

```bash
cd ai-service
.venv\Scripts\python.exe -m pytest tests -v
```

Run workspace checks individually:

```bash
npm run test -w @stylehub/shared
npm run test -w @stylehub/api
npm run test -w @stylehub/web
```

Lint and production build all Node.js workspaces:

```bash
npm run lint
npm run build
```

---

## Deployment Instructions

### Option 1: Docker Compose (Full Stack)

Ensure `.env` is populated with production secrets (`JWT_ACCESS_SECRET`, `JWT_REFRESH_SECRET`, `POSTGRES_PASSWORD`, `AI_SERVICE_API_KEY`, `CORS_ORIGIN`, `NEXT_PUBLIC_API_URL`, `NEXT_PUBLIC_SOCKET_URL`, `CLOUDINARY_*`), then launch PostgreSQL, Redis, API, and Web containers:

```bash
docker compose up --build -d
```

Apply Prisma migrations inside the API container (or against your managed PostgreSQL instance):

```bash
docker compose exec api npx prisma migrate deploy --schema apps/api/prisma/schema.prisma
```

### Option 2: Managed Cloud Deployment (Vercel / Render / Railway / Fly.io)

1. **PostgreSQL Database:** Provision PostgreSQL 15+ (with PostGIS if available) and run `npx prisma migrate deploy --schema apps/api/prisma/schema.prisma`.
2. **Python AI Service (`ai-service/`):** Deploy with Python 3.10+, run `pip install -r requirements.txt` and `uvicorn app.main:app --host 0.0.0.0 --port 8000`, and configure `AI_SERVICE_API_KEY`, `AI_CORS_ORIGINS`, and optional `REPLICATE_API_TOKEN` / `HUGGINGFACE_API_TOKEN` / `OPENAI_API_KEY`.
3. **Backend (`apps/api`):**
   - Build command: `npm run build:shared && npm run build:api`
   - Start command: `npm run start:prod -w @stylehub/api`
   - Configure all backend environment variables (`DATABASE_URL`, `JWT_*`, `CORS_ORIGIN`, `APP_TIMEZONE=Asia/Kolkata`, `AI_SERVICE_URL`, `AI_SERVICE_API_KEY`, `CLOUDINARY_*`, optional `FIREBASE_*`). Enable sticky/WebSocket support so Socket.IO `/notifications` connects reliably.
4. **Frontend (`apps/web`):**
   - Build command: `npm run build:shared && npm run build:web`
   - Start command: `npm run start -w @stylehub/web`
   - Set `NEXT_PUBLIC_API_URL`, `NEXT_PUBLIC_SOCKET_URL`, `NEXT_PUBLIC_APP_URL`, and optionally `NEXT_PUBLIC_GOOGLE_MAPS_API_KEY`.

---

## Phase Roadmap (Scope Discipline)

- **Phase 1 (Implemented):** Monorepo architecture, PostgreSQL/Prisma schema & migrations, JWT + refresh token rotation, RBAC guards, public/about/contact/auth pages, salon registration & admin verification workflow, and Light/Dark theme.
- **Phase 2 (Implemented):** Nearby salon discovery (List + Map + directions), services & pricing catalog, worker schedules/breaks/leaves, live `Asia/Kolkata` slot availability, transactional booking engine with overlap prevention, live open/closed controls, customer/owner/worker booking management, reviews, favorites, and real-time Socket.IO notifications.
- **Phase 3 (Implemented):** Python FastAPI AI microservice, Face Shape Analysis & Landmark overlay, Virtual Hairstyle Try-On (async jobs + external API connectors & clear demo fallback), Personalized Hairstyle & Weighted Salon Recommendations, StyleHub AI Assistant & Real Product Marketplace (`CartItem`, `ProductOrder`), Private My AI Styles history, and AI-to-Booking integration.

## Phase 5 business management

Open the owner dashboard and choose a location. **Compare branches** shows the current account's branches. **Branch operations** covers staff permissions and stock. **Attendance**, **Live queue**, **Finance** and **Analytics** use the selected location. Save work before switching branches. Analytics also supports all owned locations.

Customers can review proposed changes, rewards, orders and membership credits in their dashboard. The salon page includes queue entry and portfolios. Staff and managers have branch-specific access. The admin dashboard includes campaign controls and support.

Read the [implementation and test report](docs/phase-5.md) for migration order, API routes, payment rules, configuration, backup and release steps, and current limitations. Run migrations against a designated development database before starting. The new modules run without Phase 4. Payment activation requires server-side verification. The scheduled reminder scan defaults to off.
