# Monarch — Architecture & technical decisions

## 1. Stack (and why)

| Concern | Choice | Why |
|---|---|---|
| App | **Next.js 15 (App Router) + TypeScript** | One codebase for storefront, admin and API; server components keep pages fast (LCP) and SEO-friendly; route handlers + server actions replace a separate backend. NestJS/Fastify would add a second deployable with no benefit at this scale. |
| Styling | **Tailwind CSS 4** with design tokens in `src/app/globals.css` (`@theme`) | Tokens = the palette/typography of the brief; utilities (`velvet-plum`, `hairline`, `arch`, `btn-*`) encode the brand once. |
| i18n | **next-intl** — EN at `/`, AR at `/ar` with full RTL | Explicit locale toggle (no auto-redirect: international buyers stay in English). `messages/en.json` + `messages/ar.json`. Logical CSS properties (`ms-`, `ps-`, `start-`) everywhere so RTL is automatic. |
| Data | **PostgreSQL + Prisma 6** | Relational integrity for orders/quotes; JSON columns where shape varies (personalisation, settings). Migrations in `prisma/migrations`. |
| Local DB | **embedded-postgres** (real PostgreSQL binaries) | True one-command start (`npm run dev`) without Docker. Docker Compose is also provided. |
| Search | Postgres full-text (`websearch_to_tsquery`) + ILIKE fallback | No extra service. pgvector can be enabled later for the Phase 3 concierge (column + `CREATE EXTENSION vector`). |
| Images | **sharp** (analysis + renditions) + `next/image` (AVIF/WebP, responsive) | Curation scoring, 4:5 & 1:1 masters, EXIF stripped; Next serves optimised sizes. |
| Storage | `lib/storage.ts` — `local` (public/media) or `s3` (R2/S3) | Never hotlink partner images: we store our own optimised copies. |
| Payments | `lib/payments.ts` provider interface — **Stripe Checkout** (cards, Apple Pay, Google Pay) + `demo` provider | Card data never touches our servers. Network International / Telr / Tabby / Tamara = new provider implementing the same interface (ask the business first). |
| Email | Resend over HTTP, else **logged outbox** | Every email visible in Admin → Email & WhatsApp log during the demo. Templates in `lib/email.ts` (branded, table-based). React Email can replace `layout()` without changing call sites. |
| WhatsApp | **WhatsApp Business Cloud API** (`lib/whatsapp.ts`) + `wa.me` fallback | Status log per message; failures queue a retry job, then email staff. |
| Jobs | **Postgres-backed queue** (`Job` table, `SKIP LOCKED`) — `scripts/worker.ts` | Avoids running Redis for a handful of job types; BullMQ can replace it if volume grows. |
| AI | Anthropic Claude (optional) | Vision pass for image curation, cake design summaries; Phase 3 concierge (tool use over the same catalogue functions). |
| Auth | Email + password (bcrypt) & magic-link tokens, DB sessions with **hashed** tokens | Small, auditable; roles: customer, corporate_admin/buyer/approver, staff, admin, cake_maker. |
| Analytics | First-party `AnalyticsEvent` + GA4 (client after consent, server via Measurement Protocol) | Funnels in Admin → Analytics; CSV export. |
| Deploy | Dockerfile (standalone) + compose; Vercel-ready (`vercel.json` cron) | See `docs/DEPLOY.md`. |

## 2. Folder structure

```
prisma/            schema.prisma, migrations/, seed.ts, seed-data.ts, seed-content.ts
assets/            brand fonts (OFL), seed photography (your hampers; CC-licensed demo cakes + attribution.json)
public/brand/      generated logo SVG/PNG variants, favicons, OG image
public/media/      generated renditions & uploads (local driver; gitignored)
scripts/           dev.ts (one-command start), local-db.ts, worker.ts, partner-sync.ts, brand-assets.ts,
                   screenshots.ts, calibrate-images.ts, partner-report.ts
src/app/[locale]/  storefront (home, categories, product, cart, checkout, order, corporate, custom-cake, …)
src/app/admin/     admin (server components + server actions in actions.ts)
src/app/api/       route handlers (cart, checkout, delivery, leads, quotes, enquiries, uploads, stripe, cron, health…)
src/components/    site/ (header, footer, contact system), product/, listing/, checkout/, custom/, admin/, ui/
src/lib/           domain logic: pricing, delivery, orders, payments, partner/, images/, cake, email, whatsapp, auth…
messages/          en.json, ar.json
tests/unit         vitest (pricing, delivery, hours)
tests/e2e          Playwright (checkout, custom cake → WhatsApp, corporate quote, contact, admin)
docs/              this file, PLAN, DEPLOY, ADMIN_GUIDE, GO_LIVE, QA, BRAND, PARTNER_SYNC, reports/
```

## 3. Data model (Prisma) — highlights

Money is **integer fils** (AED × 100). Bilingual text uses `field` + `fieldAr`.

- **Catalogue:** `Product` (type, status, source `monarch|june_flowers`, audience, availability, lead time, cutoff override, emirates served, tiered pricing JSON, personalisation JSON, SEO, partner linkage + partner price), `ProductVariant`, `ProductImage` (status `approved|rejected|needs_review`, score, reason, metrics, perceptual hash, source/attribution, renditions), `Category` (tree), `Collection`, `Occasion` + link tables, `Bundle`/`BundleItem`.
- **Partner:** `PartnerSource` (adapter, markup default, cutoff, fulfilment contacts, *written permission flag*), `PartnerSyncRun` (stats + log), `PartnerProductChange` (diffs), `PartnerCategoryMapping` (→ category/occasion/ignore), `PartnerMarkupRule`.
- **Commerce:** `Cart`/`CartItem`, `Order` (number, public tracking token, totals incl. VAT portion, PO, billing JSON, consents), `OrderItem` (snapshot + per-item partner fulfilment status), `OrderRecipient` (multi-address, date/slot, card message), `Delivery` (proof), `OrderEvent` (timeline), `Payment`, `Invoice`.
- **Delivery:** `DeliveryZone` (fee, free threshold, same-day cutoff, lead, capacity, `isPlaceholder`), `DeliverySlot` (capacity), `BlackoutDate`.
- **Corporate:** `Company`, `CompanyUser` (roles), `Quote`/`QuoteItem`, `BrandingProof` (secure token), `RecipientList`.
- **Custom:** `CakeFlavour`/`CakeFilling`/`CakeSize`/`CakeAddon`, `CakeMaker` (WhatsApp + routing JSON), `CakeEnquiry` (+ images, notes), `HamperEnquiry`, `WhatsAppMessage` (status log).
- **Content/ops:** `Setting` (single source of truth: contact, hours, business/VAT, features, cake pricing, delivery), `ContentBlock`, `Banner` (scheduled), `Faq`, `Policy` (`needsLegalReview`), `Testimonial`/`CaseStudy` (`isPlaceholder`, `approved`), `Lead`, `Promotion` (real ones only), `AuditLog`, `ConversationLog`, `Experiment`, `AnalyticsEvent`, `Job`, `OutboxEmail`, `User`/`Session`/`MagicLinkToken`.

## 4. Key flows

- **Pricing** (`lib/pricing.ts`, unit-tested): VAT-inclusive prices, VAT *extracted*; tiered pricing; partner markup precedence product → category → default with round-up; bundle discount; custom cake estimate range (never a single price); hamper estimate.
- **Delivery** (`lib/delivery.ts`, unit-tested): Dubai-time calendar; same-day only before the *earliest* of zone cutoff and item cutoffs (partner cutoffs respected); lead times; prep buffer; blackout dates (global/per emirate); daily & slot capacity; server-side validation at checkout.
- **Checkout**: guest only; multi-recipient (assign each line); totals recomputed server-side; order created `pending_payment` → payment provider → webhook/demo marks paid → confirmation email → partner items routed to June Flowers (email/WhatsApp) → cart cleared.
- **Partner sync** (`lib/partner/*`): adapter → upsert → mapping → markup → change diffs → image curation (download, score, dedupe, renditions) → publish rule (≥1 approved image). Removals detected on full runs only. Production gated by `PARTNER_SYNC_ENABLED` **and** written permission.
- **Image curation** (`lib/images/analyze.ts`): resolution, Laplacian sharpness, exposure/contrast, saturation & colour cast, border uniformity/brightness/saturation (clean neutral backgrounds), edge-band text/overlay heuristic, collage gutters, banner aspect ratios → score 0–100 → status. Optional Claude vision rubric (logos, watermarks, hands, clutter) merges in. Monarch's own editorial (dark) photography is scored without the light-background preference.
- **Custom cake**: multi-step form (saved locally) → live estimate API → submit → server re-validates lead time → design summary (Claude if configured, else structured template with "To confirm" flags) → branded PNG card → cake-maker routing → WhatsApp (card image + summary + chat-with-customer link) or logged fallback → emails → confirmation & status page. Staff confirm final price → Stripe payment link (deposit/full).

## 5. Security

Zod validation on every input · same-origin (CSRF) check + rate limiting on state-changing APIs (`lib/http.ts`; back with Redis/Upstash when running >1 instance) · secure headers (HSTS, nosniff, frame-options, referrer, permissions) · httpOnly SameSite cookies · bcrypt + hashed session tokens · role checks in every admin page/action, cake makers scoped to their enquiries · uploads: size limit, content sniffing, re-encode (EXIF stripped), SVG rejected, optional AV hook · no card data stored · audit log for admin actions · PDPL/GDPR erasure tool (Admin → Settings) · consent-gated analytics/marketing.

PII at rest: enable storage-level encryption on the managed Postgres + bucket (standard on Neon/Supabase/RDS/R2). Column-level encryption for phone/address can be added with Prisma middleware if required by your DPO.

## 6. A/B testing hook

`Experiment` table (`key`, weighted `variants` with payloads). Assign per visitor via cookie in middleware or a server helper; record `experiment_view`/`experiment_convert` events. Intended keys: `hero_copy`, `trust_strip`, `delivery_wording`, `cta_placement`, `concierge_welcome`, `demo_prompts`. Phase 3 wires the assignment helper into those components.
