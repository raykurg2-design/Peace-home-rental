# Peace Home Rental

The Next.js app for [peacehomerental.com](https://peacehomerental.com). Peggy Howard runs the office from Palestine, Texas. Renters browse the current homes, apply, book a showing, message the office, and pay through Stripe when it is configured. The office answers in writing. The site does not use phone calls.

## Run locally

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

Without `DATABASE_URL`, data is stored in an in-memory PGlite database for that process. Owner pages use the local simulated Cursor viewer. Renter sign-in normally emails a security code through Resend.

On localhost, and only when `NODE_ENV` is not `production`, `POST /api/customer/dev-login` creates a verified demo renter session so the dashboard can be reviewed. That route returns 404 in production.

## Scripts

- `npm run dev` — development server
- `npm test` — rental rules and database checks
- `npm run build` — production build (does not connect to the database)
- `npm start` — run migrations, then serve the production build
- `npm run lint` — ESLint
- `npm run migrate` — apply `migrations/` when `DATABASE_URL` is set

## What the app does

- Public homes, search, and listing pages. Photos already published on the current site are stored in `public/properties`. Homes without a real photo show a labeled placeholder.
- Rental applications for a specific home. The owner reviews, notes, and approves or denies them.
- Showing and move-in calendar. Renters request a date. The owner publishes open days and confirms or declines.
- Contact form. Messages are stored. Resend emails the office when `RESEND_API_KEY` is set.
- Renter accounts (email security code, optional Apple sign-in) and a dashboard for applications, bookings, payments, and messages.
- Owner desk at `/owner` for listings (including photos, rent, and details), applications, bookings, payments, messages, and the contact inbox.
- Stripe Checkout for rent, deposit, and the application fee. If Stripe keys are missing, checkout is disabled and nothing is marked paid.

## Secrets

Set these in the host’s environment. Do not commit them.

| Name | Required | What to enter |
|------|----------|----------------|
| `DATABASE_URL` | For a published site | Postgres connection string. `sslmode=require` is accepted. Migrations run on `npm start`. |
| `STRIPE_SECRET_KEY` | For card payments | Stripe secret key (`sk_live_…` or `sk_test_…`). |
| `NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY` | For card payments | Matching publishable key (`pk_live_…` or `pk_test_…`). |
| `STRIPE_WEBHOOK_SECRET` | For reliable payment records | Signing secret for `https://peacehomerental.com/api/stripe/webhook`. The return page also verifies the Checkout Session with Stripe. A payment is marked paid only when Stripe reports `payment_status=paid`. |
| `RESEND_API_KEY` | For email | Resend sending key. Without it, messages are still stored and login codes cannot be emailed. |
| `RESEND_FROM_EMAIL` | Recommended | `Peace Home Rental <onboarding@resend.dev>` until DNS is verified, then `Peace Home Rental <noreply@peacehomerental.com>`. |
| `OWNER_NOTIFY_EMAIL` | Recommended | `contact@peacehomerental.com` |
| `APPLE_CLIENT_ID` | Optional | Apple Services ID. Email codes still work without it. |
| `OWNER_PASSWORD` | For the owner desk outside Cursor | At least 8 characters. Signs Peggy into `/owner` on Vercel. Cursor’s signed-in identity still works without it. |
| `APP_ORIGIN` | Optional | Defaults to `https://peacehomerental.com`. Localhost links stay on localhost. |

### Resend DNS for `peacehomerental.com`

| Type | Name | Value |
|------|------|--------|
| TXT | `resend._domainkey` | The DKIM key from the Resend dashboard for this domain |
| MX | `send` | `feedback-smtp.us-east-1.amazonses.com` (priority 10) |
| TXT | `send` | `v=spf1 include:amazonses.com ~all` |

Use the exact DKIM value Resend shows for the domain. Do not reuse an old key if Resend has rotated it.

### Stripe

1. Create a Stripe account and a restricted or secret key with Checkout access.
2. Add the three Stripe variables above.
3. In Stripe, add a webhook endpoint `https://peacehomerental.com/api/stripe/webhook` for `checkout.session.completed` and `checkout.session.async_payment_succeeded`.
4. Put that endpoint’s signing secret in `STRIPE_WEBHOOK_SECRET`.

Rent and deposit checkout open after an application is approved. The application fee opens after the application is submitted. The form itself never charges a card.

## Replace what visitors see at peacehomerental.com

The domain currently points at a Vercel deployment of the older Vite site (also served at `horizon-ever-tiger-opal.grok.me`). This repository is the app that should take that domain.

1. Merge this pull request into `main`.
2. Create a Postgres database (Neon, Vercel Postgres, or another host). Copy the connection string into `DATABASE_URL`. Prefer a direct connection for migrations if the provider gives both a pooled and an unpooled URL. `DATABASE_URL_UNPOOLED` is used for migrate when set.
3. Import the GitHub repo into a new Vercel project (framework Next.js, install `npm install`, build `npm run build`). Do not point the domain at it yet.
4. Add every secret in the table above to the Vercel project for Production.
5. Deploy. The build does not need the database. The first `npm start` on the host applies migrations. On Vercel, add a build step is not enough: set the Start command only if you run a Node server. On Vercel’s default Next.js runtime, migrations do not run inside `next build`. After the first deploy, run `DATABASE_URL=… npm run migrate` from a machine that can reach the database, or add a deploy command of `npm run build && node scripts/migrate.mjs` once the database allows connections from Vercel’s build network.
6. In Stripe and Resend, use the production URLs above.
7. In the Vercel project, add the domain `peacehomerental.com` (and `www` if you use it).
8. At the DNS host, point the domain at that Vercel project and remove it from the old Vite project so only one site answers.
9. Open `/`, a listing, `/apply`, `/account`, and `/owner`. Sign in to `/owner` with `OWNER_PASSWORD`. Submit a test application. Confirm Stripe shows a disabled state until keys exist, and a real test payment only after a test-mode charge.

Customer accounts work on either host as long as `DATABASE_URL` and Resend are set. The owner desk accepts Cursor’s signed-in identity or `OWNER_PASSWORD`.
