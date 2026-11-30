# Partner catalogue sync — June Flowers

**Authorisation first.** The agreement is verbal. The integration is built as a pluggable `PartnerAdapter` (`src/lib/partner/adapters.ts`):

| Adapter | When | Notes |
|---|---|---|
| `woo_rest` | **Preferred** — once June Flowers issues WooCommerce REST keys | Full variations (sizes/vases) with prices and stock. |
| `feed` | If they prefer to send a CSV/JSON feed | Expected shape: `{ "products": PartnerProduct[] }` (see `types.ts`). |
| `woo_store_api` | Development fallback (used for the demo) | Public Store API; robots.txt honoured, 1 req / 1.5 s, responses cached 30 min, identifying User-Agent. |

**Production gate:** sync refuses to run in production unless `PARTNER_SYNC_ENABLED=true` **and** "written permission & image-use terms received" is ticked in Admin → Partner sync.

## What the sync does
1. Fetches products; creates a mapping row for every partner category (admin-editable → Monarch category, occasion tag, or ignore).
2. Upserts products with `partnerProductId`, `partnerUrl`, `partnerPriceFils`, `partnerLastSyncedAt`; strips partner branding from names/descriptions; care text → "Care & freshness".
3. Monarch price = partner price × markup (product rule → category rule → default), rounded up (default AED 5). **Default markup is 0% until you set it.**
4. Diffs price / stock / name changes and removals (full runs) → Admin → Partner sync → *Changes to review*.
5. **Image curation**: downloads each candidate (max 8/product), perceptual-hash de-dup, scores it (sharp analysis + optional Claude vision rubric), stores 4:5 + 1:1 WebP renditions in **our** storage (never hotlinked, metadata stripped), records status/score/reason/source URL internally. Rejected images are not stored.
6. **Publish rule**: visible only with ≥1 approved image; otherwise kept as draft until staff approve or upload one.
7. Partner same-day cutoff (`cutoffTime`) and emirates served are applied to delivery logic.

## Fulfilment
On payment, partner items are routed to June Flowers by email (and WhatsApp if `fulfilmentWhatsapp` is set) with recipient, date/slot and card message, without Monarch pricing. Item status `sent_to_partner` is shown in the admin order. Status flowing back: staff update order status today; an API/webhook from the partner can call the same `setOrderStatus` logic later.

## Commands
```bash
npm run partner:sync                 # full catalogue
npm run partner:sync -- --limit 20   # quick batch
npx tsx scripts/partner-report.ts    # regenerate docs/reports/partner-sync-report.md
npx tsx scripts/calibrate-images.ts <folder>[::dark]   # tune curation thresholds on sample images
```
Scheduled: every 6 h via `/api/cron/partner-sync` (Vercel Cron) or `npm run jobs:work`.
