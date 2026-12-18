# TeamCA Client Portal

Multi-tenant B2B client portal for **TeamCA Digital Solutions** (`https://clientportal.teamca.in`).

## Technology Stack

- **Frontend & APIs**: Next.js (App Router), TypeScript, Tailwind CSS, deployed on **Cloudflare Workers** via `@opennextjs/cloudflare`
- **Authentication**: **Clerk** (Email/Password, Google OAuth, Email Verification, Password Reset, Organizations, RBAC)
- **Database**: **Cloudflare D1** (SQLite) with migrations in `migrations/`
- **File Storage**: **Cloudflare R2** with organization-scoped keys and authenticated download streaming

## Environment Variables

Copy `.env.example` to `.env.local` for local Next.js development, and `.dev.vars.example` to `.dev.vars` for local Cloudflare Workers preview.

| Variable | Scope | Description |
| --- | --- | --- |
| `NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY` | Public / Client & Server | Clerk Publishable Key from your existing Clerk application |
| `CLERK_SECRET_KEY` | Secret / Server Only | Clerk Secret Key (set via `wrangler secret put` in production) |
| `NEXT_PUBLIC_CLERK_SIGN_IN_URL` | Public | `/sign-in` |
| `NEXT_PUBLIC_CLERK_SIGN_UP_URL` | Public | `/sign-up` |
| `NEXT_PUBLIC_CLERK_AFTER_SIGN_IN_URL` | Public | `/dashboard` |
| `NEXT_PUBLIC_CLERK_AFTER_SIGN_UP_URL` | Public | `/dashboard` |
| `APP_ENV` | Server | `development` or `production` |
| `NEXT_PUBLIC_APP_URL` | Public | `http://localhost:3000` (dev) or `https://clientportal.teamca.in` (prod) |

## Local Development

```bash
npm install
npm run db:migrate:local
npm run dev
```

## Production Deployment (Cloudflare Workers)

1. Authenticate Wrangler:
   ```bash
   npx wrangler login
   ```
2. Create D1 database, R2 bucket, and KV namespace (if not already created) and update `wrangler.jsonc` IDs:
   ```bash
   npx wrangler d1 create teamca-portal-db
   npx wrangler r2 bucket create teamca-portal-files
   npx wrangler kv namespace create KV_CACHE
   ```
3. Apply D1 migrations to production:
   ```bash
   npm run db:migrate:prod
   ```
4. Set production secrets (never commit secrets):
   ```bash
   npx wrangler secret put CLERK_SECRET_KEY --env production
   npx wrangler secret put NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY --env production
   ```
5. Build and deploy to Cloudflare Workers (`clientportal.teamca.in` custom domain):
   ```bash
   npx opennextjs-cloudflare build
   npx wrangler deploy --env production
   ```

> **DNS Note**: `wrangler.jsonc` attaches the `clientportal.teamca.in` custom domain only. Do not alter the root `teamca.in` DNS records or nameservers.
