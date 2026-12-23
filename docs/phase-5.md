# StyleHub Phase 5 implementation and verification

This is a local engineering build. The existing owner account groups Salon rows by ownerId. One Salon represents a location. Single-location accounts use the same paths. No Phase 4 work, external payment or paid deployment was performed. After the initial preview, the configured external database was backed up and migrated with authorization.

## Implementation by module

Paths in the API column start under `apps/api/src`. Routes start at `/api`. UI filenames are under `apps/web/src/components/dashboard` unless indicated. Migration suffixes refer to `apps/api/prisma/migrations`. The complete schema is in `apps/api/prisma/schema.prisma`. The existing owner, worker, customer and admin pages, public salon page, API client, shared types and Nest app module wire these features together.

| Order and feature | Main API files and routes | UI and persistence | Checks and boundaries |
| --- | --- | --- | --- |
| 1-2. Audit and migration plan | Existing auth, schedules, bookings, products and notification services | Three earlier migrations plus twelve Phase 5 migrations | The original orders had no gateway settlement evidence. No historical order was labeled paid. |
| 3. Branches | Updated salons service and controller. New salons/operations.controller.ts. GET salons/branches, GET salons/my with branchId, branches/:id/operations, role and open | Owner location switcher, BranchOperations.tsx, branch migration | Compared two locations, switched profiles, checked manager access and denied another owner. Roles are per worker profile. A worker has one home location. |
| 4. Staff | staff/staff.module.ts, availability service and controller, workers service. branches/:id/staff, clock/:action and leave/:leaveId/:decision | StaffReport.tsx and owner/OwnerWorkersPanel.tsx, staff migration | Tested concurrent clock-in and denied self-approval. Closed shifts feed hours, late minutes, overtime and performance. Existing schedules, breaks and holidays apply. No payroll processing. |
| 5. Live queue | queue/queue.module.ts and plan.ts, GET and POST queue/:id and GET queue/history | LiveQueue.tsx, queue migration | Checked two sessions, position changes, skip, call, start, complete and cancellation. The full-screen view shows token numbers only. Estimates account for shifts, service length, breaks and bookings. Old entries expire on queue activity. |
| 6. Scheduling | Updated bookings service and controller. bookings/changes, waitlist, :id/alternatives, :id/reschedule and :id/no-show | Changes.tsx and owner/OwnerAppointmentsPanel.tsx, changes migration | Tested proposal confirmation, duplicate decisions, alternatives and rejection of future no-shows. A proposal leaves the original booking intact. Waitlist alerts invite booking without a reservation. No automatic bulk reassignment. No-shows retain applied benefits. |
| 7. Rewards | loyalty/loyalty.module.ts, rewards/mine, rewards/:id and rewards/redeem/:id | Rewards.tsx, rewards and order_settlement migrations | Checked earning, redemption, cancellation restoration, expiry, replay and reversal. Points are branch specific. Four tiers use lifetime earnings after reversals. Referral and campaign awards are outstanding. |
| 8. Memberships and checkout | memberships/memberships.module.ts, memberships/plans/:id, mine, order/:id, verify/:id, :id/redeem, products/:id/order, verify, cancel and webhook | Memberships.tsx including Orders, memberships and order_settlement migrations | Tested signed payment logic, amount mismatch, credits, renewal timing rules, duplicate capture and refund reconciliation with simulated provider responses. Fixed-term purchases require verification. No automatic recurring charges. |
| 9. Campaigns | coupons/coupons.module.ts, coupons/discover/current, coupons/:id and coupons/apply/:id | Coupons.tsx and home/HomeDynamicSections.tsx, coupons migration | Checked capped percentage, minimum, limits, duplicate application and stacking. Fixed and percentage service offers support first visits and members. Product coupons remain open. |
| 10. Portfolio | portfolios/portfolios.module.ts, portfolios/salon/:id, portfolios, portfolios/:id and favorite/:id | Portfolio.tsx, portfolio migration | Consent validation, public gallery, before and after slider, service tags, filter and saved stylists. External upload round trip untested. |
| 11. CRM | crm/crm.module.ts, crm/:id, preferences and engage | Directory.tsx, preferences migration | Checked salon scope and opt-out. Segments use visits, spend, inactivity and membership. Marketing is opt-in and in-app. |
| 12. Inventory | salons/operations.controller.ts, products/stock.ts and products.service.ts. branches/:id/inventory/:productId and stock | BranchOperations.tsx, branch and inventory_finance migrations | Supplier receipts, batches, transfers, adjustments, checkout deductions and low-stock alerts. Concurrent buyers could not buy the same last unit. Fixed duplicate movement references on cancellation. Expiry reminders track receipts. Lot depletion and FIFO are outstanding. |
| 13. Finance | finance/finance.module.ts, GET and POST finance/:id | Finance.tsx and customer order invoices, inventory_finance and order_settlement migrations | Checked expense deduplication, branch isolation, monthly results, partial and full refunds. CSV, Excel XML and print or save PDF. The workbook is SpreadsheetML XML. The invoice is a basic product statement. |
| 14. Analytics | analytics/analytics.module.ts, analytics/:id or analytics/all with start, end, worker and service | Analytics.tsx, Recharts, existing records | Verified appointment counts and service value for the selected India dates, chart rendering and a 390 px viewport. Customer retention uses previous completed visitors. Product metrics use confirmed orders and are omitted under service or worker filters. |
| 15. Notifications | notifications/reminders.service.ts, gateway, module and service | Socket provider and existing notification center, reminders_support migration | Checked stable event keys, room authorization and private booking payload removal. Scans retry with backoff. The scanner runs in process. No durable failed-job queue, SMS, email or external push delivery. |
| 16. Support | support/support.module.ts, GET and POST support, POST support/:id | Support.tsx, reminders_support migration | Checked access scope. Includes replies, assignment to self, priority, escalation, status counts and history. Evidence URLs are public Cloudinary assets. Keep sensitive material out of attachments. |
| 17. Admin | Updated admin service and controller, GET admin/business and PATCH admin/campaigns/:id/disable | Admin dashboard, existing admin activity and new ticket records | Campaign actor and audit transaction tested. Shows active memberships and suspended terms. Advanced fraud review, reported-review moderation, platform configuration and optional platform subscriptions remain open. |
| 18-20. UI, verification and release | Updated auth, uploads, health, main bootstrap, exception filter, Dockerfiles, Compose and GitHub Actions | Dashboard integration, real product empty state, protected session cookie and upload header checks | API, shared, web, browser and database results below. No external deployment. |

## Accounting and checkout decisions

* Analytics groups by scheduled visit date. Finance uses completion time for services, capture time for online sales, creation time for offline orders and local processing time for refunds. All date ranges are inclusive in Asia/Kolkata. Gross value includes covered service discounts. Net subtracts discounts and refunds. Estimated result subtracts recorded expenses. Enter supplier expenses once.
* Services and offline orders have no verified receipt. Net verified payments include online products and memberships less processed refunds. A membership-covered booking contributes only its remaining charge. Pending product orders are excluded. Cash reconciliation, other income, gateway fee accounting, payment instrument breakdown and platform commission accounting are outstanding.
* When gateway configuration is present, eligible new single-location product orders use online payment. Mixed-location and legacy orders retain offline behavior. Reservations can be cancelled before checkout opens. After a gateway order is created, customers can resume checkout. Abandoned reservations require operator reconciliation. Do not release stock while a capture may still arrive.
* Any processed refund reverses the purchase reward once and suspends membership benefits. A fully refunded term becomes cancelled. Partial refund handling is deliberately conservative and requires business review. The ledger offsets spent reversed points against future earnings. Physical stock returns are separate. Out-of-order provider events and interrupted checkouts require reconciliation before live rollout.
* A refresh token is set via an HttpOnly cookie scoped to /api/auth. Browser clients send credentials and receive an access token in JSON. Use a same-site HTTPS deployment. The server checks branch access. Socket updates signal the UI to fetch authorized records.

## Prepare a release

1. Use Node 22 and PostgreSQL 16. Copy missing variables from `.env.example` into a private environment. Preserve existing settings. Use a separate database and credentials for each environment. Restrict PostgreSQL and Redis to trusted hosts. Use unique, randomly generated JWT access and refresh secrets. Set CORS_ORIGIN to explicit frontend origins. Use BIND_HOST=127.0.0.1 for loopback previews. Set NEXT_PUBLIC_API_URL including /api, NEXT_PUBLIC_SOCKET_URL and NEXT_PUBLIC_APP_URL at build time.
2. Set REDIS_ENABLED and REDIS_URL only for an available Redis instance. Enable REMINDERS_ENABLED=true on one instance to scan for appointments, terms, expiring points and inventory. Failed scans log reminder_scan_failed and retry. Watch API server errors, slow-request logs and database readiness. The API can start with a disconnected database. Require the health response to report a connected database before routing traffic.
3. For photos configure CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, CLOUDINARY_API_SECRET and CLOUDINARY_FOLDER server-side. JPEG, PNG and WebP have a 5 MB limit. Header checks alone do not provide malware scanning or private storage.
4. For a test checkout set server-only RAZORPAY_KEY_ID, RAZORPAY_KEY_SECRET and RAZORPAY_WEBHOOK_SECRET. Use test-mode credentials and an isolated HTTPS test endpoint for POST /api/memberships/webhook with payment.captured and refund.processed. Validate checkout, webhook delivery, retry, capture, refund and expired term behavior in the provider test environment before any live use. Follow the [checkout integration guide](https://razorpay.com/docs/payments/payment-gateway/web-integration/standard/integration-steps/) and [webhook verification guide](https://razorpay.com/docs/webhooks/validate-test/). Keep secrets out of public variables and logs.
5. Before a schema change take an encrypted, access-controlled backup. Use a protected service account with libpq settings or a private password file. Keep daily snapshots and provider point-in-time recovery. Verify a restore into a new empty database before changing production. Never reset a populated database.

```sh
pg_dump --format=custom --file=stylehub-pre-release.dump --dbname=stylehub
pg_restore --list stylehub-pre-release.dump
createdb stylehub_restore_check
pg_restore --exit-on-error --no-owner --dbname=stylehub_restore_check stylehub-pre-release.dump
```

6. Confirm the target host and database first. For release validation run the following from the repository root against the designated isolated database. The settlement test requires STYLEHUB_TEST_DATABASE_URL with host 127.0.0.1 and all migrations applied. It rolls back its test rows. The GitHub verification workflow uses an ephemeral PostgreSQL service.

```sh
npm ci
npm run prisma:generate
npm run prisma:migrate:deploy -w @stylehub/api
npx prisma migrate status --schema apps/api/prisma/schema.prisma
npm run build:shared
npm run lint
npm test
npm run build
node apps/api/test/settlement-postgres.cjs
```

7. For local containers inspect `docker compose config --quiet` before starting the stack. The API image runs migrations at startup. For a managed release run the migration job once, start the compiled API and web app with NODE_ENV=production, provide TLS and WebSocket forwarding and verify GET /api/health and /api/docs. Hold traffic if health degrades. Roll back application binaries first if compatible. If data recovery is needed, stop writes, restore to a fresh target, check counts and payment records, then switch the database connection after review. Preserve post-backup transactions for reconciliation.

## Local URLs and database verification

Open [StyleHub](http://localhost:3000) for the normal site. Its [REST base URL](http://localhost:4000/api) returns service information and links to the [readiness check](http://localhost:4000/api/health) and [Swagger documentation](http://localhost:4000/api/docs). Set NEXT_PUBLIC_API_URL to the URL including /api. Set NEXT_PUBLIC_SOCKET_URL to the API origin without /api. The separate earlier preview uses ports 3106 and 4105 and has isolated test records.

The configured external database originally had three migrations. A custom PostgreSQL archive was encrypted for the Windows user account with DPAPI. The application schema was restored locally and the 12 pending migration files were rehearsed and matched by checksum before deployment. All 28 original application tables retained their row counts. All 15 migrations completed. Chrome verified the homepage API requests and salon listing. Keep the archive private. To obtain a standard pg_restore archive on the same Windows account, use a protected destination outside the repository and supply the original archive path.

```powershell
$encryptedPath = Read-Host 'Path to .dump.dpapi archive'
$destination = Read-Host 'New private .dump file path'
$bytes = [System.Security.Cryptography.ProtectedData]::Unprotect(
  [System.IO.File]::ReadAllBytes($encryptedPath), $null,
  [System.Security.Cryptography.DataProtectionScope]::CurrentUser
)
$file = [System.IO.File]::Open($destination, [System.IO.FileMode]::CreateNew)
try { $file.Write($bytes, 0, $bytes.Length) } finally { $file.Dispose() }
```

Use pg_restore into an empty database. The rehearsal used only the public schema and skipped ownership and privileges to avoid provider-specific roles and extensions. Protect the decrypted file as sensitive data.

## Verification record

* Local PostgreSQL on loopback had all 15 migrations applied. The preview was isolated from the configured external database. The settlement integration test used PostgreSQL with simulated provider responses and rolled back all inserted rows.
* API tests covered 19 suites with 48 passing tests including the public API root and health check. Three shared tests and one web route smoke test passed. Both workspace TypeScript checks, the Nest build and the Next.js production build passed. A build that inherited NODE_ENV=development from a preview process failed on the 404 page. The clean production run generated all 22 static pages. The browser flow exercised owner and customer accounts in Chrome, finance CSV contents, a parsed Excel XML download, order invoice controls, full-screen queue display and desktop and mobile analytics.
* A live Socket.IO test joined two owned locations and rejected a third. An early browser run targeted a hidden desktop navigation item. Explicit desktop and mobile viewports resolved the test issue. A database uniqueness error on cancelled stock was corrected by giving the return its own reference.
* Pending validation includes real Razorpay test-mode delivery, Cloudinary uploads, long-running socket recovery, accessibility across all screens, load and multi-instance tests, production backup recovery, container startup and the hosted CI job. The workflow verifies builds and tests. Deployment remains manual.
