# Phase 3 verification

Verified 2 December 2026 in the local workspace.

| Check | Result |
|---|---|
| TypeScript | Pass |
| ESLint | Pass, zero warnings |
| Vitest business invariants | 14/14 pass |
| Playwright | 25/25 pass |
| Next.js production build | Pass |
| npm audit, production dependencies | Zero reported vulnerabilities |

## Changes

- Mobile ivory contrast tokens strengthened; dark-mode secondary text improved.
- Accessible names added to profile/avatar links; keyboard access to seat legend.
- Focusable main target and first-tab skip link.
- Branded not-found screen and retryable client error boundary.
- MIME-sniffing, referrer and device-permission response headers.
- Cron sweep now fails closed when its bearer secret is missing or incorrect.
- Slot changes clear previous seat selection in the event handler.
- Isolated E2E database and repeatable browser/accessibility checks.

## Scope and limits

Browser checks use local development demo authentication, not production OAuth.
Accessibility regression checks cover 11 primary routes, one dark dashboard and
one desktop student list; they reject serious/critical axe findings rather than
asserting universal accessibility conformance. The client error boundary has been
build-checked but its thrown-error recovery flow is not browser-tested. Production
PostgreSQL/RLS, OAuth, deployed cron, PWA installation and real devices still need
acceptance testing. No production authentication bypass was added.

## Follow-up hardening

- Unit suite now passes 35 tests, including 5 two-library isolation regressions,
  8 Google identity checks and 8 production configuration checks.
- Lint, typecheck and production build pass after these changes.
- Re-ran the 13 axe and 4 existing resilience checks: 17/17 passed.
- Added and passed a reduced-motion entrance regression separately. The full
  workflow suite was not rerun during this follow-up; its prior result is 8/8.
- Reduced-motion CSS keeps entrance content visible even before hydration.
- Error copy no longer claims an unverified guarantee that data was saved.

These tests exercise application-level scoping on embedded PostgreSQL; hosted
PostgreSQL roles/RLS and production OAuth remain separate release gates.
