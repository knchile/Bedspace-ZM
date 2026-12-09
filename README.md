# BedSpaceZM.com

**Find Your Student Accommodation in Zambia.** A mobile-first marketplace connecting university and college students with landlords of hostels, rooms, bedsitters and boarding houses.

| | |
|---|---|
| Framework | Next.js 16 (App Router, Turbopack, `src/proxy.ts`), React 19, TypeScript |
| UI | Tailwind CSS v4, shadcn-style components (Radix), lucide icons, Recharts |
| Database | PostgreSQL on **Neon**, **Drizzle ORM** + SQL migrations |
| Auth | **Auth.js** (next-auth v5), credentials + bcrypt, JWT sessions, role-based access |
| Files | **Cloudinary**: public photos, plus *authenticated* (private) identity documents |
| Payments | **Lipila** adapter (env-configured; see [Lipila integration](#lipila-integration)) + a test-only mock |
| Hosting | **Vercel** (+ Vercel Cron) |

BedSpaceZM only charges **platform fees** (listing, featured listing, booking fee, or custom charges). It never collects or holds rent or deposits.

---

## 1. Local setup

Requirements: Node 20+, PostgreSQL 14+ (local or a Neon database).

```bash
npm install
cp .env.example .env          # then fill in the values (see below)
npm run db:migrate            # apply drizzle/*.sql migrations
npm run db:seed               # institutions, amenities, fee definitions (all fees inactive), settings
ADMIN_EMAIL=you@example.com ADMIN_PASSWORD='a-strong-password' ADMIN_NAME='Your Name' npm run admin:create
npm run db:seed:demo          # OPTIONAL: demo landlords/students/listings (refuses to run in production)
npm run dev                   # http://localhost:3000
```

Minimum `.env` for local development:

```env
DATABASE_URL=postgres://user:pass@localhost:5432/bedspace
AUTH_SECRET=<openssl rand -base64 32>
AUTH_TRUST_HOST=true
NEXT_PUBLIC_APP_URL=http://localhost:3000
PAYMENT_PROVIDER=mock          # test-mode payments, local only
CRON_SECRET=<anything>
```

Without Cloudinary credentials, uploads are stored on local disk in development: images go to `public/uploads` and private documents to `./storage`, which is outside the public folder. In production, uploads are refused until Cloudinary is configured.

Demo accounts (`npm run db:seed:demo`), all with password `Demo12345`:

- `student@demo.bedspacezm.com`
- `landlord@demo.bedspacezm.com` (verified)
- `landlord2@demo.bedspacezm.com`
- `landlord3@demo.bedspacezm.com`

### Scripts

| Script | Purpose |
|---|---|
| `npm run dev` / `build` / `start` | Develop / production build / serve |
| `npm run typecheck` | TypeScript check |
| `npm run db:generate` | Generate a new SQL migration after editing `src/db/schema.ts` |
| `npm run db:migrate` | Apply migrations (safe to run repeatedly) |
| `npm run db:seed` | Idempotent reference data (institutions, amenities, charges, settings) |
| `npm run admin:create` | Create or promote an administrator from `ADMIN_*` env vars |
| `npm test` | Unit tests (Vitest) |
| `npm run test:e2e` | Browser end-to-end tests (Playwright). See the header of `tests/e2e/*.cjs` for prerequisites |

---

## 2. Database

- Schema: `src/db/schema.ts`
- Migrations: `drizzle/`
- 24 tables:
  - users, student/landlord profiles, institutions
  - properties, images, amenities
  - landlord verifications, verification documents
  - favourites, enquiries and messages, bookings
  - platform charges, payments, payment events, payment webhook events
  - notifications, reviews, reports, platform settings, audit logs, rate limits
- Integrity is enforced in the database:
  - check constraints (prices ≥ 0, available rooms ≤ total rooms)
  - a partial unique index allowing only **one active booking per student per property**
  - a unique `(provider, event_key)` index for idempotent webhooks
  - a unique payment reference
- Neon: use the **pooled** connection string (`-pooler` host) for `DATABASE_URL` on Vercel. Run migrations from your machine or CI with the same URL.

---

## 3. Deploying to Vercel

1. **Push to GitHub** and import the repo in Vercel. The framework preset is Next.js, with no build overrides.
2. **Create a Neon database** (free tier is fine to start). Copy the pooled connection string.
3. **Set environment variables** in Vercel → Project → Settings → Environment Variables, following `.env.example`:
   - `DATABASE_URL`
   - `AUTH_SECRET`
   - `NEXT_PUBLIC_APP_URL=https://bedspacezm.com`
   - `CLOUDINARY_*`
   - `CRON_SECRET`
   - `PAYMENT_CALLBACK_SECRET`
   - `PAYMENT_PROVIDER=lipila`
   - the `LIPILA_*` values (leave `LIPILA_INTEGRATION_VERIFIED=false` until tested)
4. **Migrate and seed** from your machine against the production database:
   ```bash
   DATABASE_URL='<neon url>' npm run db:migrate
   DATABASE_URL='<neon url>' npm run db:seed
   DATABASE_URL='<neon url>' ADMIN_EMAIL=… ADMIN_PASSWORD=… ADMIN_NAME=… npm run admin:create
   ```
   Do **not** run `db:seed:demo` in production.
5. **Deploy.** `vercel.json` registers a daily cron (02:00 UTC) on `/api/cron/maintenance`. Vercel authenticates it with `CRON_SECRET`. The cron:
   - re-checks stuck payments
   - expires abandoned ones
   - expires accepted bookings that passed their confirmation deadline, and releases their rooms
   - cleans up rate-limit rows

   The Hobby plan allows one run per day. On Pro you can run it hourly.
6. **Add the domain** `bedspacezm.com` in Vercel → Domains and update DNS.
7. In **Cloudinary**, nothing extra is needed. Documents are uploaded with `type: "authenticated"` and served only through signed, short-lived URLs from `/api/files/[id]`, which checks the requester's role and logs admin access.

Cost at launch: Vercel Hobby, Neon Free and Cloudinary Free are all K0. Upgrade Vercel to Pro when you need commercial use or hourly cron.

---

## 4. Admin setup

1. Create the first admin with `npm run admin:create`. Admins cannot self-register; the register form only allows student or landlord.
2. Sign in, then open **/admin/settings**:
   - support email, phone and WhatsApp (shown on the Contact page)
   - the booking confirmation window in hours (default 48)
   - "Require admin review for listings" (recommended: on)
3. **Fees** are seeded **inactive**:

   | Fee | Default amount |
   |---|---|
   | Listing | K100 |
   | Featured | K150 for 30 days |
   | Booking | K50 |

   A fee **cannot be activated until payments are available**, so nobody is asked to pay through a gateway that isn't live. Custom charges can be created too.
4. **Institutions:** the eight seeded institutions (UNZA, CBU, Mulungushi, LAMU, Cavendish, Evelyn Hone, Northrise, ZIBSIP) are editable under **/admin/institutions**. Add more there.
5. **Daily work queues** on the admin overview:
   - landlord verifications: view private documents, approve or reject with a reason
   - listings awaiting review
   - user reports
   - open payments

---

## 5. Lipila integration

### Status

The official Lipila API documentation (docs.lipila.dev) **could not be reached** from the build environment. Per the project rules, **no endpoint, auth scheme, field name, signature or response format has been invented.** Instead:

- Everything Lipila-specific is configured through environment variables:
  - `LIPILA_BASE_URL`
  - `LIPILA_AUTH_HEADER` / `LIPILA_AUTH_PREFIX`
  - `LIPILA_MOBILE_COLLECTION_PATH`
  - `LIPILA_COLLECTION_STATUS_PATH`
  - `LIPILA_CARD_COLLECTION_PATH`
- Request fields follow Lipila's published Flutter SDK (pub.dev `lipila_flutter`): `referenceId`, `amount`, `accountNumber`, `currency`, `narration`, `callbackUrl`. **Confirm them against the official docs.**
- The provider reports itself **unavailable** until every value is set **and** `LIPILA_INTEGRATION_VERIFIED=true`. While unavailable:
  - fees cannot be activated
  - the admin dashboard shows a warning
  - pay pages say payments are unavailable
  - nothing pretends to work

### What the platform already does (provider-independent)

- Payments are **initiated server-side only**. Secrets never reach the browser.
- Each payment has a unique reference (e.g. `BSZ-BKG-…`) and is linked to its user, purpose and service.
- **Duplicate protection:**
  - one open payment per service
  - a retry after failure gets a new reference
  - the booking or property row is locked (`SELECT … FOR UPDATE`) during activation
- **Callbacks are never trusted:**
  - Each callback URL carries a per-payment HMAC token (`PAYMENT_CALLBACK_SECRET`).
  - Forged callbacks are rejected.
  - Every accepted callback triggers a **server-to-server status check**, and only that result can mark a payment paid.
  - Amount and currency are cross-checked.
- **Idempotent webhooks:**
  - Every delivery is stored in `payment_webhook_events`, with a unique key per authenticated payload.
  - Replays are acknowledged with 200 and ignored.
  - Rejected attempts cannot block a later genuine callback.
- **Browser redirects never mark anything paid.** The pay page only polls the server, which asks the provider.
- **Pending and failed handling:**
  - polling and a "check status" button
  - cron re-checks
  - expiry after the payment window
  - clear failure messages with retry
- **Full event log** per payment (`payment_events`) and an admin **reconciliation** screen. From there an admin can:
  - re-check with the provider
  - manually resolve, which requires a note and a dashboard-confirmation checkbox, and is audit-logged
- Revenue reports count only `environment = live`, successful payments.
- Service activation happens in the same transaction as the status change:
  - listing fee → listing goes to review
  - featured → `featured_until` is extended
  - booking fee → booking is confirmed

### To go live, request from Lipila

1. API base URLs (sandbox and live).
2. Authentication method: header name, any prefix such as `Bearer`, and how keys are issued.
3. The **mobile money collection** endpoint: exact request JSON and response JSON, including the transaction-ID field.
4. The **transaction status** endpoint: path, how the reference is passed, response fields, and the list of status values.
5. **Callback/webhook format** and whether it is **signed**. If so, the header, algorithm and secret. If Lipila signs callbacks, add verification in `LipilaProvider.parseWebhook` (`src/server/payments/lipila.ts`); it already receives the raw body and headers.
6. Card collection (hosted checkout) endpoint and redirect behaviour, if wanted.
7. Sandbox test numbers and behaviours, plus amount/currency formats (ZMW, decimals).

### Then

1. Fill in the `LIPILA_*` variables (with `LIPILA_ENVIRONMENT=sandbox`).
2. Adjust field names in `src/server/payments/lipila.ts` if the docs differ.
3. Register the callback URL `https://<your-domain>/api/payments/lipila/callback`. The platform appends `?ref=…&token=…` automatically per payment.
4. Run a sandbox payment end-to-end: success, failure, timeout and duplicate callback.
5. Set `LIPILA_INTEGRATION_VERIFIED=true`.
6. Switch `LIPILA_ENVIRONMENT=live` with live keys.
7. Activate fees in **/admin/settings**.

### Local testing without Lipila

Set `PAYMENT_PROVIDER=mock`. The flows behave as follows:

- Pay pages show a **TEST MODE** banner.
- Numbers ending `0001` succeed and numbers ending `0002` fail. Simulate buttons are also available.
- Simulated outcomes go through the real callback and verification pipeline.
- Test payments are stored with `environment = test` and excluded from revenue.

The mock is refused automatically when `VERCEL_ENV=production`.

---

## 6. Security summary

**Accounts and access**

- bcrypt password hashing.
- JWT sessions that are re-validated against the database on every request, so suspension takes effect immediately.
- Role-based access in three layers: `proxy.ts` route guards, plus server checks in every page and action.
- All input is validated server-side with Zod.

**Abuse protection**

- Postgres-backed rate limiting covers:
  - login (per email and per IP)
  - registration
  - enquiries, bookings, reports and uploads
  - webhooks

**Files and documents**

- Uploads are checked by magic bytes (real MIME type), with size and count limits.
- Images are compressed in the browser.
- Identity documents are **private**: served only to the owner or to admins via signed URLs, and every admin view is audit-logged.

**Contact details**

- A landlord's phone and WhatsApp are shown only to signed-in students. Public landlord profiles never show contact details.

**Platform**

- Security headers in `next.config.ts`.
- CSV exports are admin-only, neutralise formula injection, and are audit-logged.
- Audit log covers:
  - verifications
  - moderation
  - suspensions
  - payment resolutions
  - settings and fee changes
  - document access
  - exports

---

## 7. SEO

- Clean URLs:
  - `/property/[slug]`
  - `/accommodation/in/[town]`
  - `/accommodation/near/[institution]`
  - `/accommodation/type/[category]`
  - `/landlords/[id]`
- Location pages return **404 unless real, published inventory exists**, and only inventory-backed pages appear in `sitemap.xml`.
- Search-result pages are `noindex` to avoid thin and duplicate pages.
- Per-page titles, descriptions and canonicals.
- Open Graph image.
- JSON-LD:
  - `Accommodation`/`Offer` on property pages
  - `BreadcrumbList` on location pages
  - `FAQPage`
- `robots.txt` blocks everything outside production.

---

## 8. Feature status

### Functional

**Public site and search**

- Homepage with:
  - hero search
  - featured, recent and popular locations
  - verified landlords
  - how it works and benefits
  - testimonials, labelled as sample
  - CTA and footer
- Search with every filter in the spec:
  - province, town, institution, distance, category, price range
  - single/shared, furnished, electricity, water, Wi‑Fi, bathroom
  - available now, verified landlord
  - newest and price sorting, plus distance sort and pagination
- Property page:
  - gallery
  - amenities
  - utilities
  - map link
  - reviews
  - similar listings
  - WhatsApp and click-to-call (signed-in students only)
  - enquiry, booking and report actions
  - mobile sticky call-to-action

**Accounts**

- Student and landlord registration and login, profiles, change password.

**Students**

- Favourites, enquiry threads, booking requests, booking progress tracker, payments history, notifications.
- Reviews, which require a confirmed booking.

**Landlords**

- Dashboard with stats and a views chart.
- Property create and edit with multi-photo upload and choice of cover photo.
- Availability updates.
- Submit for review, archive, delete.
- Enquiries and bookings: accept or reject.
- Payments.
- Verification submission with private documents.

**Verification**

- The unverified → pending → verified/rejected workflow, with admin approval only and revocation.

**Bookings**

- pending → accepted (atomic room reservation) → awaiting payment → confirmed. A booking can also be rejected or cancelled.
- Deadline-based expiry with automatic room release.
- Double-booking prevention.

**Admin**

- Overview with charts.
- Verifications, listing moderation and featuring.
- Users (suspend or reactivate), reports, reviews moderation.
- Bookings and enquiries overview.
- Payments list, detail and reconciliation.
- Institutions CRUD.
- Analytics with CSV exports.
- Settings and configurable fees, audit log.

**Payments**

- The full payment lifecycle, verified end-to-end with the mock provider:
  - initiation, status polling, verification
  - webhook idempotency, expiry, reconciliation
- Listing, featured and booking fees, plus custom charges.

**SEO and pages**

- Location and category landing pages, sitemap, robots, OG image, structured data.
- Static pages: About, Contact, FAQ, Safety, Pricing, Privacy, Terms.

### Remaining / requires your input

- **Lipila go-live.** Needs the official API documentation and credentials listed in §5, then a sandbox test. Until then real payments are disabled by design. All fees are free, which is a valid launch mode.
- **Email and SMS notifications.** Only in-app notifications exist today. Recommended next step: Resend's free tier for email, or a Zambian SMS gateway.
- **Password reset by email.** Depends on choosing an email provider. Admins can currently help users manually.
- **Interactive maps.** The site links to Google Maps from coordinates; there is no embedded map yet. Leaflet with OpenStreetMap would add one for free.
- **Legal review.** Privacy and Terms are solid drafts aligned with Zambia's Data Protection Act 2021, but should be reviewed by a lawyer before launch.
- **Refunds.** These are handled in the Lipila merchant dashboard. The platform flags payments that need review but does not automate refunds.
- **Optional.** Reviews from landlords, saved searches and alerts, and multi-admin roles such as separating moderator from finance.

---

## 9. Testing

- `npm test` runs the unit tests: validation, phone normalisation and payment-state mapping.
- `npm run test:e2e` runs the Playwright tests against a running server with demo data:
  - a 70-check smoke test of every public, student, landlord and admin page, including role isolation and contact privacy
  - a 37-check business-flow test:
    - registration, favourites, enquiries
    - booking, duplicate-booking refusal, landlord acceptance with room reservation
    - fee activation, test-mode payment and verified confirmation
    - webhook replay and forgery
    - listing creation, photo upload, review and approval
    - private document upload, access control and admin verification
    - suspension

---

## 10. Project structure

```
src/
  app/                 routes: (site) public, (auth), student/, landlord/, admin/, (shared) notifications/account/pay, api/
  components/          ui/ primitives, forms/, property/, search/, dashboard/, landlord/, admin/, site/
  db/                  schema.ts, index.ts
  lib/                 constants, utils, validation (zod)
  server/              session/RBAC, actions/ (server actions), queries/, payments/ (service + providers), storage, rate-limit, audit, notifications
scripts/               migrate, seed, seed-demo, create-admin
drizzle/               SQL migrations
tests/                 unit tests + e2e/
```

Built by Ntangi Technologies.
