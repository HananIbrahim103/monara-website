# Go-live checklist

## Business & legal
- [ ] Legal name, **TRN**, registered address, bank details → Admin → Settings → business (set `isPlaceholder: false`)
- [ ] Contact numbers, WhatsApp numbers (support + corporate), emails, studio address, hours → Settings → contact/hours
- [ ] All **policies reviewed by a lawyer**; untick *needs legal review* (Admin → Content)
- [ ] Real prices for every Monarch product; untick *sample price*; replace demo cake photography (currently CC-licensed placeholders with credits)
- [ ] Delivery fees, free thresholds, cutoffs, capacity per emirate; untick *sample values*
- [ ] Cake flavours/sizes/prices/add-ons and cake-maker WhatsApp number(s)
- [ ] Confirm hamper contents & non-alcoholic status of sparkling drinks; halal status per product
- [ ] Resolve the "MONÀRA BOUTIQUE" branded photos (hamper7 hidden; hamper11 cropped)
- [ ] Testimonials/case studies: only real, consented ones
- [ ] Settings → features: `demoMode: false`

## Partner (June Flowers)
- [ ] **Written permission** for product data & images, incl. image-usage terms → tick in Admin → Partner sync
- [ ] Prefer WooCommerce REST keys or a feed (adapter switch); set `PARTNER_SYNC_ENABLED=true`
- [ ] Markup rules, partner same-day cutoff, fulfilment email/WhatsApp, order status hand-back process
- [ ] Review the *needs review* image queue

## Payments
- [ ] Stripe account activated for UAE; **live keys** + webhook secret; Apple Pay domain verified
- [ ] Decide on Tabby/Tamara/Network International/Telr (needs your approval)
- [ ] Test a real low-value order end-to-end and refund it

## Messaging
- [ ] **WhatsApp Business** verification (Meta Business Manager), phone number ID, permanent token; approved templates for messages outside the 24h window
- [ ] Resend domain verified (SPF/DKIM/DMARC), `EMAIL_FROM` on your domain

## Infrastructure
- [ ] Domain + **DNS** (apex + www), **SSL**
- [ ] `NEXT_PUBLIC_SITE_URL`, `ALLOW_INDEXING=true`, `CRON_SECRET`
- [ ] Managed Postgres with **backups/PITR**; R2/S3 bucket + CDN domain
- [ ] **Analytics**: GA4 ID + API secret; verify consent banner behaviour
- [ ] **Monitoring**: uptime on `/api/health`; Sentry DSN
- [ ] Rotate the seed admin password; create named staff accounts; remove unused roles
- [ ] Submit sitemap to Google Search Console & Bing; verify hreflang
