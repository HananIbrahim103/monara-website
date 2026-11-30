# Monarch — Luxury Boutique

Luxury corporate & personal gifting for the UAE: curated hampers, fresh flowers (with partner June Flowers), celebration cakes and bundles. Next.js 15 · TypeScript · Tailwind 4 · Prisma/PostgreSQL · next-intl (EN + AR/RTL) · Stripe · WhatsApp Cloud API · Claude (optional).

> **This is a demonstration build.** Prices, delivery fees, cutoffs, contact details, policy text and cake pricing are clearly-flagged **sample data**. Mini-cake photos are temporary openly-licensed images. See `docs/GO_LIVE.md`.

## Quick start (one command)
Requirements: Node 20.11+ (22 recommended). No Docker or Postgres install needed.

```bash
npm install
npm run dev          # → http://localhost:3000   (PORT=3100 npm run dev to change)
```
First run: starts an embedded PostgreSQL in `.data/pg`, applies migrations, seeds sample data — including a polite first import of 40 June Flowers products with automated image curation (a few minutes) — then starts Next.js.

- Storefront: `/` (English) · `/ar` (Arabic)
- Admin: `/admin` — `admin@monarch.local` / `MonarchAdmin!2026` (or `SEED_ADMIN_PASSWORD`) — **change it**
- Demo payments work without Stripe keys (no money taken). Emails & WhatsApp messages are logged in Admin → Email & WhatsApp log until providers are configured.

> **Tip — keep the project outside OneDrive/Dropbox.** Cloud-sync placeholders (reparse points) break Next.js's `.next` cache and stop Playwright discovering tests. If you see `EINVAL readlink .next/...`, delete `.next` and restart; better, move the folder to e.g. `C:\dev\monarch`.

With Docker instead: `cp .env.example .env && docker compose up --build && docker compose run --rm seed`.

## Scripts
| | |
|---|---|
| `npm run dev` | embedded DB + migrate + seed (first run) + Next dev |
| `npm run build` / `start` | production build / server |
| `npm test` | unit tests (pricing, VAT, markup, delivery, cutoffs, hours) |
| `npm run test:e2e` | Playwright (set `BASE_URL` to reuse a running server) |
| `npm run db:seed` / `db:reset` | seed / reset + seed |
| `npm run partner:sync [-- --limit N]` | June Flowers sync + report |
| `npm run jobs:work` | background worker (WhatsApp retries, scheduled sync) |
| `npm run brand:assets` | regenerate logo/favicons/OG from vector outlines |
| `npx tsx scripts/screenshots.ts / /ar` | visual QA screenshots → `.data/shots` |

## Documentation
- `docs/ARCHITECTURE.md` — stack decisions, folder structure, data model, security
- `docs/PLAN.md` — phased plan and what's done
- `docs/PARTNER_SYNC.md` · `docs/reports/partner-sync-report.md`
- `docs/BRAND.md` — logo recreation, tokens, **font decision**, photography notes
- `docs/ADMIN_GUIDE.md` · `docs/DEPLOY.md` · `docs/GO_LIVE.md` · `docs/QA.md`
- `.env.example` — every environment variable, documented

## Credits
Fonts: Cormorant Garamond, Jost, Playfair Display (SIL OFL). Demo cake photos: see `assets/seed/cakes/attribution.json` (CC BY / BY-SA, credited on product pages).
