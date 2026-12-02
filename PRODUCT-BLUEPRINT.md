# STUDY OS — Product Blueprint v1.0

**Prepared:** 2 December 2026
**Status:** Awaiting owner approval → then development begins
**Product:** Premium mobile-first SaaS for private study library owners to manage seats, students, memberships, fees and payments.

---

## 1. Product Vision

STUDY OS is the operating system for a private study library. An owner should be able to admit a student in under 30 seconds, see exactly which seats are free, know who owes money today, and collect a fee in two taps — all from a phone, with a UI that feels like a premium commercial product rather than an admin template.

**Design north star:** Obsidian Ivory — quiet luxury. Warm ivory surfaces, obsidian ink, a restrained brass accent, beautiful type, and motion that feels expensive but never slow.

---

## 2. Requirements Summary (from 30-question discovery)

### 2.1 Scope & Admission
| # | Decision |
|---|---|
| MVP scope | **Core only**: students, seats/slots, fees & payments, basic dashboard. Attendance, staff, reports come later. |
| Admission flow | **Quick Add**: full name + mobile/WhatsApp + joining date → auto slot & fee → done. Extra details editable later. |
| Extra student fields | **Minimal at launch** — only the 3 confirmed fields. |
| Student lifecycle | **Active / Inactive**. Inactive frees the seat and stops billing. |
| Duplicate mobile | **Blocked** — a second active student cannot share a mobile number in the same library. |

### 2.2 Seats & Slots
| # | Decision |
|---|---|
| Seat setup | Owner enters total seats → **auto-numbered 1…N**. |
| Assignment | **Manual pick** during admission from available seats. |
| Sharing | **Allowed**: one seat may hold 1 Half-Time Morning + 1 Half-Time Afternoon student. Full Time occupies a seat exclusively. |
| Slot change | **Not self-service in MVP** — handled by ending the membership and creating a fresh admission (re-admission), which preserves history and re-applies the correct fee. |
| Seat view | **Both**: visual numbered grid (color-coded by slot) + searchable list with status filters. |

### 2.3 Fees & Payments
| # | Decision |
|---|---|
| Billing cycle | **Monthly from joining date** (anniversary billing: joined 12th → due 12th monthly). |
| Automation | **Automatic dues** generated each cycle; overdue immediately after the due date. No grace period, no late fee in MVP. |
| Fee override | **Not allowed** — the slot default fee always applies. |
| Payment recording | **Full payments only** against a due. No partials, no advances in MVP. |
| Receipt | **On-screen confirmation only** in MVP (PDF receipts are post-MVP). |

### 2.4 Attendance, Staff, Reports, Notifications
| # | Decision |
|---|---|
| Attendance | **Not in MVP.** Preferred future method: manual Present/Absent tapping. |
| Staff | **Owner-only MVP.** Future: Google OAuth staff accounts with owner-controlled per-person permissions. |
| Dashboard | **Core metrics**: active students, seat occupancy, monthly collection, total dues, overdue amount. |
| Reports | **None in MVP** — dashboard totals + searchable/filterable lists suffice. |
| Fee reminders | **Manual WhatsApp**: app prepares the message + due details; owner taps Send (wa.me deep link). |
| Owner notifications | **In-app notification center** (payments received, overdue fees, system events). |
| Communication log | **None in MVP.** |

### 2.5 Plans, Settings, Platform
| # | Decision |
|---|---|
| SaaS pricing | **Single plan + free trial.** |
| Multi-branch | **Single library only at launch.** (Data model remains tenant-scoped so branches are possible later without a rewrite.) |
| Settings | **Basic library profile**: name, logo, contact details, address, three slot fees, seat count. |
| Mobile delivery | **Installable PWA**, fast on poor connections. |
| Navigation & motion | **Premium motion**: bottom tabs, animated dashboard figures, polished micro-interactions, prominent Quick Add action. |

### 2.6 Pre-confirmed decisions (carried forward)
- Owner login: **Google OAuth only** at launch. Mobile OTP is a future update.
- Staff: separate accounts with owner-controlled permissions (**post-MVP**).
- Slots: **Full Time, Half Time Morning, Half Time Afternoon**.
- Owner sets all three default fees once; correct fee auto-applies at admission.
- Student minimum: full name, mobile/WhatsApp, joining date.
- Numbered seats, not floor plans.
- Payments: **Cash, UPI, and owner-connected payment gateways**.
- Security, database reliability and tenant isolation from day one.

---

## 3. Scope Reconciliation Notes (please confirm)

1. **Attendance & staff are excluded from MVP** per your answers, even though the original brief listed them as modules. Your preferred future designs (manual attendance; Google-OAuth staff with custom permissions) are preserved in the roadmap.
2. **Payment gateways:** your "confirmed decisions" include owner-connected gateways, while the questionnaire favored a lean payment flow. Blueprint keeps **Cash + UPI recording in MVP** and schedules **one owner-connected gateway (recommended: Razorpay payment links + webhook reconciliation) as the final pre-launch phase**. Confirm the provider.
3. **Multi-branch:** deferred to post-MVP per Q27, but every table carries `library_id` with row-level isolation, so enabling branches later is additive, not a migration.
4. **Slot changes:** implemented as *re-admission* (end membership → new admission) rather than an edit, preserving fee/seat history and automatically applying the new slot's fee.
6. **SaaS subscription billing:** MVP implements plan status + trial expiry gating; charging owners can start with manual/payment-link collection and move to automated billing post-launch.

---

## 4. Final MVP Feature List

### A. Authentication & Onboarding
- Google OAuth sign-in/sign-out (owner only); secure HTTP-only sessions.
- First-run onboarding wizard: library profile → seat count → three slot fees → done.
- Route protection; unauthenticated users never see app data.

### B. Dashboard (Home)
- Active students count; seat occupancy (occupied vs total, slot-aware); this month's collection; total outstanding dues; overdue amount.
- Animated metric cards; tap-through to the relevant filtered list.
- Recent payments feed; in-app notification center with unread badge.

### C. Students
- Quick Add (3 fields) with duplicate-mobile blocking and inline validation.
- Student list: search by name/mobile, filter Active/Inactive, sort by joining date/due status.
- Student profile: details, current membership & slot, seat, fee history, payment history, due status.
- Edit details; mark Inactive (frees seat, stops future dues); reactivate.
- Re-admit flow for slot changes (ends old membership, starts new one, new fee applies).

### D. Seats & Memberships
- Auto-generated numbered seats from owner's seat count; add/remove seats later in Settings.
- Visual grid + list views; states: Free, Full Time, HT Morning, HT Afternoon, Shared (M+A), Blocked.
- Manual seat picker during admission showing only valid seats for the chosen slot.
- Hard conflict prevention: Full Time cannot coexist with any half-time on a seat; same-slot double booking impossible (enforced in DB, not just UI).
- Membership record per admission: slot, locked fee amount, start date, status.

### E. Fees & Dues Automation
- Nightly job generates the next due on each active membership's monthly anniversary.
- Due statuses: Pending → Paid, or Overdue after due date (automatic).
- Dues list with filters: All / Pending / Overdue / Paid; per-student ledger.
- Dashboard totals always derived from dues/payments, never manually edited.

### F. Payments
- Record full payment against a specific due: amount pre-filled, method = Cash / UPI / Gateway, optional note.
- Atomic transaction: payment insert + due marked Paid + notification, or nothing.
- On-screen success confirmation with payment reference.
- Gateway phase (pre-launch): owner connects gateway keys; generate payment link; webhook marks due paid idempotently.

### G. Notifications & Reminders
- In-app notifications: payment received, dues newly overdue, trial/system events; mark read/unread.
- WhatsApp reminder button on any pending/overdue due: opens WhatsApp with student number + prefilled message (amount, due date, library name).

### H. Settings & Subscription
- Library profile: name, logo, phone, email, address; three slot fees; seat count management.
- Appearance: Obsidian Ivory (light) / Obsidian (dark) / System.
- Plan status + trial countdown; graceful read-only/locked state after trial expiry (no data deletion).

### I. PWA & Platform
- Installable, app icon/splash, standalone display, offline-tolerant shell with graceful "you're offline" states for data actions.
- Mobile-first layouts; excellent tablet/desktop adaptation.
- Accessibility: focus states, reduced-motion support, 44px touch targets, semantic markup.

---

## 5. Post-MVP Roadmap (in likely order)
1. PDF receipts + WhatsApp receipt sharing.
2. Attendance (manual daily marking, history, monthly summary).
3. Staff accounts (Google OAuth) + owner-controlled permission checklist + audit trail.
4. Reports + CSV export (collections, dues, occupancy, slot revenue).
5. Multi-branch support + branch switcher.
6. Automated WhatsApp/SMS reminders, communication timeline, templates.
7. Partial/advance payments, discounts/concessions, late fees, grace periods.
8. Native app wrappers if demanded.

---

## 6. UI/UX Direction

### 6.1 Theme — "Obsidian Ivory"
| Token | Light (Ivory) | Dark (Obsidian) |
|---|---|---|
| Background | `#F7F4EC` warm ivory | `#141311` obsidian |
| Surface/card | `#FFFDF8` | `#1D1B18` |
| Primary text | `#191813` | `#F2EDE2` |
| Muted text | `#6E6A5E` | `#A7A194` |
| Accent (brass) | `#A67C2E` | `#D2A84E` |
| Success / Warning / Danger | deep green / amber / oxblood | tuned equivalents |
| Borders/hairlines | `#E7E1D3` | `#2C2924` |

- **Typography:** premium geometric/humanist sans for UI (e.g., Manrope or Plus Jakarta Sans) with a high-character display face for large numbers; tabular numerals for money.
- **Iconography:** one consistent set (Lucide), 1.5px stroke, no mixing.
- **Motion:** Framer Motion — spring-based tab transitions, count-up metrics, staggered card entrances, seat-grid state transitions, haptic-like press feedback. All respect `prefers-reduced-motion`.
- **Mobile navigation:** bottom tabs — **Home · Students · Seats · Fees · More** — with a raised central **Quick Add** action. Desktop gets a slim sidebar with the same information architecture.
- **Forms:** large touch targets, sticky primary actions, inline validation, optimistic UI with rollback on failure.

### 6.2 Key screens
Onboarding wizard · Dashboard · Students list · Quick Add sheet · Student profile · Seat grid · Seat list · Dues list · Record payment sheet · Notifications · Settings · Paywall/trial state.

---

## 7. Application Architecture (proposed — pending approval)

| Layer | Choice | Why |
|---|---|---|
| Framework | **Next.js (App Router) + TypeScript** | One codebase for PWA, server actions/API, SEO-safe marketing page. |
| UI | **Tailwind CSS + Radix primitives + Framer Motion** | Bespoke design system without template look; accessible primitives. |
| Data | **PostgreSQL (Supabase managed)** | Relational integrity for seats/dues/payments; managed backups; RLS for tenant isolation. |
| ORM | **Drizzle** (SQL-first, typed migrations) | Explicit constraints/transactions; no magic. |
| Auth | **Auth.js with Google provider**, DB-backed sessions | Owner-only OAuth; staff providers added later without rework. |
| Jobs | **Scheduled cron (Vercel Cron / Supabase scheduled function)** | Nightly due generation + overdue sweep, idempotent. |
| Validation | **Zod** at every server boundary | Never trust client input. |
| PWA | **Serwist/next-pwa** | Installable, offline shell, update prompts. |
| Testing | **Vitest + Testing Library + Playwright** smoke flows | Protect money/seat invariants. |
| Hosting | **Vercel + Supabase** | Fast global delivery, simple ops. |

### 7.1 Tenant isolation & security
- Every business row carries `library_id`; the signed-in owner maps to exactly one library.
- **Defense in depth:** (1) server-side data-access layer always scopes by `library_id`; (2) Postgres **Row-Level Security** policies as a backstop; (3) authorization checks in every server action.
- Google OAuth only; no passwords to leak. Secure, HTTP-only, SameSite cookies.
- Gateway secrets encrypted at rest and never exposed to the client; webhook signature verification + idempotency keys.
- Rate limiting on auth/payment endpoints; audit log for money and seat mutations.
- Money stored as integer minor units (paise) — never floats. Dates stored as `date`; library timezone (default Asia/Calcutta) drives billing.

### 7.2 Reliability invariants (enforced in DB transactions)
1. A seat can never have two active allocations in the same slot; Full Time excludes all half-time allocations on that seat (unique partial indexes + transactional check).
2. A due is generated at most once per membership per billing period (unique constraint on membership + period).
3. A due can be paid at most once; payment + due update + notification commit atomically.
4. Inactive student ⇒ no active seat allocation and no future dues.
5. Duplicate active mobile per library is impossible (partial unique index).

---

## 8. Database Structure (core tables)

- **users** — id, google_sub (unique), email, name, avatar_url, created_at.
- **libraries** — id, owner_user_id (FK), name, logo_url, phone, email, address, city, state, timezone, currency, seat_count, full_time_fee, ht_morning_fee, ht_afternoon_fee (integer paise), plan_status (trial/active/expired), trial_ends_at, created_at.
- **seats** — id, library_id, number, is_active, unique(library_id, number).
- **students** — id, library_id, full_name, mobile, joining_date, status (active/inactive), created_at, updated_at. Partial unique index on (library_id, mobile) where status = active.
- **memberships** — id, library_id, student_id, slot (full_time/ht_morning/ht_afternoon), fee_amount, started_on, ended_on, status (active/ended), created_at.
- **seat_allocations** — id, library_id, seat_id, membership_id, slot, started_on, ended_on, is_active. Unique partial index (seat_id, slot) where is_active; transactional rule blocking full_time + any half-time overlap.
- **fee_dues** — id, library_id, student_id, membership_id, period_start, period_end, due_date, amount, status (pending/paid/overdue), paid_at, payment_id. Unique (membership_id, period_start).
- **payments** — id, library_id, student_id, due_id, amount, method (cash/upi/gateway), gateway_ref, note, paid_at, recorded_by, created_at. Unique gateway_ref where present.
- **notifications** — id, library_id, user_id, type, title, body, read_at, created_at.
- **audit_logs** — id, library_id, actor_user_id, action, entity, entity_id, metadata jsonb, created_at.
- **gateway_connections** (pre-launch phase) — id, library_id, provider, key_id, encrypted_secret, status, created_at.

**Reserved for post-MVP:** branches, staff_members, staff_permissions, attendance_records, message_templates, communication_logs, subscriptions/invoices.

**Indexes:** all FKs; (library_id, status) on students/dues/memberships; (library_id, due_date) on fee_dues; (library_id, paid_at) on payments.

---

## 9. Phased Development Plan

**Phase 0 — Foundation (repo, design system, schema)**
Repo + CI + env validation; Obsidian Ivory tokens, typography, dark mode, base components; DB schema + migrations + RLS; Auth.js Google login; app shell with bottom tabs + Quick Add.
*Exit:* owner can sign in, see the empty shell, toggle theme, install PWA.

**Phase 1 — Library setup, Students, Seats**
Onboarding wizard (profile, seat count, 3 fees); seat generation; Quick Add admission with manual seat picker and slot-aware availability; students list/profile/edit/inactivate; seat grid + list; membership creation and re-admission flow.
*Exit:* owner can configure the library, admit students into valid seats, and never double-book.

**Phase 2 — Fees, Payments, Dashboard, Notifications**
Nightly due generation + overdue sweep (idempotent); dues list + student ledger; record full Cash/UPI payment atomically; dashboard metrics + recent payments; in-app notifications; WhatsApp reminder deep links.
*Exit:* a full billing cycle runs correctly across month boundaries and anniversaries; dashboard totals reconcile with dues/payments.

**Phase 3 — Gateway, Subscription, Hardening, Launch**
Owner-connected gateway (payment links + verified webhooks); trial/plan gating; PWA polish, motion pass, empty/error/offline states; accessibility + reduced motion; security review (RLS tests, rate limits, secret handling); Playwright smoke tests; seed/demo data; production deploy.
*Exit:* launch checklist green; owner can run the library end-to-end from a phone.

---

## 10. Open Items Before Coding
1. **Repository access (current blocker)** — owner will reconnect GitHub and provide the repository URL. No development begins until the repo is available.
2. **Stack — APPROVED:** Next.js App Router, TypeScript, Tailwind, Radix, Framer Motion, PostgreSQL/Supabase, Drizzle, Auth.js, Vercel.
3. **Gateway — DEFERRED to first post-launch release.** Provider to be selected then; Razorpay remains the recommendation for India.
4. **Trial length** — still to be confirmed before Phase 3 (14 days recommended).
