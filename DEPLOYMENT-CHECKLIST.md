# STUDY OS deployment acceptance checklist

## 1. Configure a staging deployment

- Create a dedicated PostgreSQL/Supabase database. Keep staging separate from production.
- Configure DATABASE_URL using the appropriate pooled connection string; use the provider's TLS guidance.
- Generate distinct random AUTH_SECRET and CRON_SECRET values (at least 32 characters each).
- Configure AUTH_GOOGLE_ID and AUTH_GOOGLE_SECRET from a Google Web OAuth client.
- Set NEXT_PUBLIC_APP_URL to the deployment's public HTTPS origin, without a path.
- Keep STUDYOS_DEMO_MODE false or unset. Never use demo seed data in production.
- Register the exact callback URL: `https://YOUR-DOMAIN/api/auth/callback/google`.
- Restrict deployment-environment access and avoid exposing secrets in logs or screenshots.

## 2. Validate and migrate

Run `npm run check:production` in an environment with deployment variables injected.
It checks configuration shape only, not credential validity or live connectivity.
It deliberately does not load local env files unless `-- --local-env` is supplied.

- Back up an existing database before applying migrations.
- Run `npm run db:migrate` against the intended database using a privileged migration connection.
- Review the resulting RLS policies and grants. The application DB role is trusted;
  deny-all Data API policies do not isolate arbitrary queries made by that role.
- Run lint, typecheck, tests and production build.
- Deploy and verify the root page, login page and HTTPS responses.

## 3. OAuth and tenant acceptance (manual, required)

- Sign in as owner A using Google, complete onboarding and create a student.
- Sign out; confirm protected pages/actions cannot be used anonymously.
- Sign in as an unrelated Google owner B and create a separate library.
- Confirm owner B cannot read or mutate A's student, seat, due or payment IDs.
- Confirm neither owner can access tenant tables via the public Supabase Data API.
- Verify callback URLs, session cookie security and sign-out behavior on the real domain.
- Confirm production still requires Google sign-in if demo mode is accidentally set.

## 4. Billing and operations

- Verify Cash and UPI record full dues exactly once, including a double-submit attempt.
- Verify month-end anniversary dates, late payments and inactive student handling.
- Call `/api/cron/sweep-dues` without a bearer token: expect 401.
- Call with the configured secret: expect success; repeat and confirm no duplicate dues.
- Verify Vercel cron schedule `30 0 * * *` (00:30 UTC / 06:00 IST daily).
- Verify backups and restore procedure; configure error monitoring without logging student PII.
- Check mobile Chrome/Safari, keyboard and screen-reader workflows, and PWA installation.

## Release gate

Do not describe the app as production-accepted until these live checks have passed.
The local browser suite uses development demo auth; it does not verify OAuth, a
hosted database, cron scheduling, or real-device behavior. Gateway payments and
PDF receipts remain post-launch scope.
