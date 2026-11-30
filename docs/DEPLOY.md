# Deployment guide

> Hosting provider and domain are your decision (see "Needs your input" in the summary). Two recommended paths:

## Option A — Vercel + managed Postgres + Cloudflare R2 (recommended)
1. **Database**: create a Postgres 16/17 database (Neon, Supabase or AWS RDS, region closest to UAE e.g. `me-central-1`/Bahrain/Frankfurt). Ensure UTF-8. Copy the pooled connection string → `DATABASE_URL` (add `?sslmode=require`).
2. **Storage**: create an R2 bucket + public custom domain (e.g. `media.your-domain.ae`). Set `STORAGE_DRIVER=s3`, `S3_ENDPOINT`, `S3_BUCKET`, `S3_ACCESS_KEY_ID`, `S3_SECRET_ACCESS_KEY`, `MEDIA_PUBLIC_BASE_URL`, `MEDIA_PUBLIC_HOST`.
3. **Vercel**: import the GitHub repo. Framework: Next.js. Build command `npm run build`. Add every variable from `.env.example` (Production + Preview). Set `NEXT_PUBLIC_SITE_URL` to the final domain and `ALLOW_INDEXING=true` for production only.
4. **Migrate & seed once** (from your machine or CI): `DATABASE_URL=… npx prisma migrate deploy` then `DATABASE_URL=… STORAGE_DRIVER=s3 … npx tsx prisma/seed.ts` (set `SEED_PARTNER_LIMIT=0` until June Flowers' written permission is recorded).
5. **Stripe**: add webhook endpoint `https://your-domain/api/stripe/webhook` with events `checkout.session.completed`, `checkout.session.async_payment_succeeded`, `checkout.session.expired`; copy the signing secret → `STRIPE_WEBHOOK_SECRET`. Enable Apple Pay domain verification in Stripe → Settings → Payment methods.
6. **Cron**: `vercel.json` calls `/api/cron/partner-sync` every 6h; set `CRON_SECRET` (Vercel sends it automatically as a Bearer token).
7. **Worker** (WhatsApp retries): run `npm run jobs:work` on a small always-on host (Fly.io/Render worker) **or** rely on the cron + staff email fallback.
8. **Domain & SSL**: add the domain in Vercel; SSL is automatic. Add `www` redirect.

## Option B — single VPS / Fly.io / Render with Docker
```bash
cp .env.example .env   # fill in values
docker compose up -d --build          # db + app + worker
docker compose run --rm seed          # first time only
```
Put Caddy/Nginx in front for TLS (Caddy: `your-domain { reverse_proxy app:3000 }`). Mount `public/media` on a persistent volume (already in compose) or use S3/R2.

## Health, monitoring, backups
- Health check: `GET /api/health` (DB round-trip) — wire into uptime monitoring (Better Stack, UptimeRobot).
- Errors: add Sentry (`npx @sentry/wizard@latest -i nextjs`, set `SENTRY_DSN`). Not installed by default to keep the demo dependency-light.
- Backups: enable automated daily backups + PITR on the managed DB (Neon/Supabase/RDS). Docker: `docker compose exec db pg_dump -U monarch monarch | gzip > backup-$(date +%F).sql.gz` via cron; copy off-box (R2). Test a restore quarterly.
- Rate limiting: in-memory per instance; for multi-instance use Upstash Redis (swap `rateLimit` in `lib/http.ts`).

## Local development
```bash
npm install
npm run dev            # embedded Postgres + migrations + seed (first run) + Next dev on :3000 (PORT=3100 to change)
npm test               # unit tests
npm run test:e2e       # Playwright (BASE_URL=http://localhost:3000 to reuse the dev server)
```
