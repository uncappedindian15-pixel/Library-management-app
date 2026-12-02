# Library Manager

**The premium operating system for private study libraries.**
Seats, students, memberships, fees and payments — managed beautifully from a phone.

- **Product blueprint:** [`PRODUCT-BLUEPRINT.md`](./PRODUCT-BLUEPRINT.md) (approved requirements, architecture, data model, phased plan)
- **Design:** Obsidian Ivory theme with dark mode, Manrope + Sora, Lucide icons, Framer Motion
- **Delivery:** Mobile-first installable PWA

---

## Stack

| Layer | Choice |
|---|---|
| Framework | Next.js 16 (App Router) + React 19 + TypeScript |
| UI | Tailwind CSS v4, Radix primitives, Framer Motion, Lucide |
| Database | PostgreSQL — Supabase in production, embedded PGlite locally |
| ORM | Drizzle (typed SQL, generated migrations, RLS backstop) |
| Auth | Auth.js v5, Google OAuth only (owner) |
| Validation | Zod at every server-action boundary |
| Jobs | Vercel Cron → `/api/cron/sweep-dues` (nightly, idempotent) |
| Tests | Vitest — 14 invariant tests on a real embedded PostgreSQL |

## Getting started (local)

```bash
npm install
cp .env.example .env.local     # local defaults work out of the box
npm run db:migrate             # create schema in .data/pglite
npm run db:seed                # demo library with 20 students
npm run dev                    # http://localhost:3000
```

With no `DATABASE_URL`, the app uses **PGlite** (a real PostgreSQL build) persisted
under `.data/pglite`, so constraints and transactions behave exactly as production.
With no Google credentials, `STUDYOS_DEMO_MODE=true` gives a demo owner session —
it is **hard-disabled in production builds**.

### Scripts

| Command | Purpose |
|---|---|
| `npm run dev` | Start the app |
| `npm run build` / `start` | Production build / serve |
| `npm test` | Invariant test suite |
| `npm run typecheck` | TypeScript, no emit |
| `npm run db:generate` | Generate a Drizzle migration from the schema |
| `npm run db:migrate` | Apply migrations (+ enable RLS in Postgres) |
| `npm run db:seed` | Seed the demo library |
| `npm run db:reset` | Recreate the local database from scratch |

## Environment variables

See [`.env.example`](./.env.example). Production requires:

- `DATABASE_URL` — Supabase Postgres connection string
- `AUTH_SECRET`, `AUTH_GOOGLE_ID`, `AUTH_GOOGLE_SECRET` — Google OAuth
- `CRON_SECRET` — protects the scheduled sweep endpoint
- `NEXT_PUBLIC_APP_URL` — canonical app URL

`STUDYOS_DEMO_MODE` must be `false` (or unset) in production.

## Architecture notes

**Tenant isolation.** Every business row carries `library_id`. The data-access layer
scopes every query to the signed-in owner's library, RLS policies deny direct
Supabase Data API access as a backstop, and every server action authorizes through
`requireLibrary()`.

**Money.** Integer minor units (paise) only. Never floats.

**Billing.** Anniversary billing — joining on the 12th means due on the 12th monthly.
31st joiners clamp to month-end and return to the 31st. Dues are generated
idempotently by a nightly cron plus a self-healing sweep on dashboard/fees reads.

**Seat invariants (database-enforced):**

1. Same-slot double booking is impossible (`seat_allocations_seat_slot_active_key`).
2. Full Time excludes all half-time allocations on a seat (`seat_allocations_seat_fulltime_active_key`).
3. One active membership per student; one due per membership per period; one payment per due.
4. Duplicate active mobile per library is impossible (`students_active_mobile_key`).
5. Inactivating a student frees the seat and stops future billing while preserving
   earned receivables and financial history.

**Payments.** Cash and UPI in the MVP, recorded atomically with the due update and
notification. Owner-connected gateway (payment links + verified webhooks) is the
first post-launch release.

## Project structure

```
src/
  app/
    (app)/            Authenticated shell: dashboard, students, seats, fees,
                      notifications, settings, more
    onboarding/       First-run library setup wizard
    login/            Google OAuth + local demo entry
    api/              Auth.js handlers, signout, cron sweep
    actions.ts        All server actions (Zod-validated, tenant-scoped)
  components/         Design-system primitives + app shell + motion
  db/                 Drizzle schema, client, types
  lib/                Domain logic, billing engine, money, session, utils
tests/                Invariant tests on embedded PostgreSQL
drizzle/             Generated SQL migrations
public/               PWA manifest icons, service worker
```

## Deployment

1. Create a Supabase project; set `DATABASE_URL`.
2. `npm run db:migrate` (applies schema and RLS policies).
3. Configure Google OAuth credentials and `AUTH_SECRET`.
4. Deploy to Vercel; `vercel.json` registers the nightly cron.
5. Set `STUDYOS_DEMO_MODE=false`.

## Roadmap

See the blueprint. Next releases: payment gateway + PDF receipts → attendance →
staff accounts & permissions → reports/CSV → multi-branch → automated reminders.

## Browser and accessibility regression tests

Install Chromium once with `npx playwright install chromium`. With no E2E server running:

```bash
npm run test:e2e:setup
```

Start `bash e2e/server.sh` in a separate terminal, then run `npm run test:e2e`.
The server uses an isolated `.data/e2e-pglite` database and development-only demo auth.
Stop it before rerunning setup or directly opening that database with scripts; PGlite
must not be opened concurrently by separate processes. Normal preview data is untouched.
Set `E2E_BASE_URL` to audit a separately managed test deployment instead.

The 25 browser checks cover 8 core workflows, 13 axe checks (11 routes, plus dark
mode dashboard and desktop student list), and 4 resilience/security checks. Axe
checks enforce no serious/critical WCAG A/AA findings; they do not certify full
WCAG conformance or replace keyboard/screen-reader testing. Reduced-motion mode
keeps contrast checks deterministic during entrance animations.

The cron endpoint fails closed: `CRON_SECRET` must be set, and requests must send
`Authorization: Bearer <secret>`. Never expose that secret to client code.

### Remaining production acceptance checks

- Exercise Google OAuth with production callback URLs and real owner accounts.
- Validate migrations, tenant isolation, backups and RLS on production PostgreSQL.
- Verify cron scheduling with the deployed secret and billing timezone.
- Manually review screen-reader flows, installability and real mobile browsers.
- Cash/UPI remain manual recording methods; gateway and PDF receipts are post-launch.

## Production preflight

Run `npm run check:production` with deployment variables injected. See
[DEPLOYMENT-CHECKLIST.md](./DEPLOYMENT-CHECKLIST.md) for the required live acceptance
checks. This command validates configuration only and never prints credentials.
Google sign-in requires a verified email and matching Google subject; an existing
Google-linked email cannot be relinked to a different subject.
