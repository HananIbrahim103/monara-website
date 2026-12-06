# Changes progress — "Changes_to_be_made.pdf" + rename to Monara

Legend: ✅ done · 🔄 in progress · ⏳ not started · ❓ waiting on you

| # | Change | Status | Notes |
|---|---|---|---|
| 1 | Rename brand Monarch → Monàra (text, logo, emails, cards, metadata) | ✅ | Logo redrawn as **MONÀRA**; site text, emails, PDFs, enquiry cards, Arabic (مونارا) and database content updated. Admin login unchanged (`admin@monarch.local`). Internal code names / folder names left as-is (not visible to visitors). |
| 2 | New home-page hero image | ✅ | Your photo is 976×768 px, so it looks slightly soft full-screen on big monitors. A larger original (2400 px+ wide) would be sharper. Old hero kept in `assets/seed/_previous/`. |
| 3 | New **Chocolates** category (4 products from your photos), same layout as other shop pages | ✅ | `/chocolates` with *Trays & Baskets* and *Boxed Chocolates*; in header menu and home tiles. **Names & prices are samples**: edit in Admin → Products. |
| 4 | Remove "Corporate / Personal / Alcohol-free" filters on shop pages | ✅ | Budget chips removed too (replaced by the price slider). |
| 5 | Shorter banner; remove "LUXURY BOUTIQUE" eyebrow, ornament line and description | ✅ | Header unchanged (per your answer). |
| 6 | Cakes banner: keep only "Shop all cakes" + "Custom cake enquiry" — same for Flowers, Hampers, Bundles, Chocolates, Occasions | ✅ | Flowers → *Build a bouquet*, Hampers → *Bespoke hamper*, Bundles/Chocolates/Occasions → *Shop all* only. Sub-categories & occasions moved into the sidebar. |
| 7 | Filters as a plum sidebar (Category / Occasion / Price slider), sort unchanged | ✅ | Sidebar on desktop; slide-in drawer with *Clear all / View N items* on mobile. |
| 8 | New **Build a bouquet** page (occasion, flowers with pictures, live price, live preview, box/wrap/vase in olive branding, flower-meaning card, message, suggested products) | ✅ | `/build-a-bouquet` — 14 flowers with colour choices and illustrated pictures, unlimited stems, live preview & estimate, round/square box, paper wrap or vase (olive + MONÀRA), meaning card (traditional + international), message, 4 similar ready-made bouquets. Sends to WhatsApp and logs in Admin → Leads. **Stem & packaging prices are samples** (`src/lib/bouquet.ts`). |
| 9 | Custom cake: live cake preview + snapshot in the card, "starting from" price, 7-day notice, occasion moved to step 1, full colour picker, topper & candle catalogue pop-up, dietary (sugar/dairy/gluten free), baker-confirmation disclaimer (WhatsApp within 2 days), auto-open WhatsApp chat with baker, delivery/pickup note | ✅ | All done. 10 toppers + 6 candle types added with **sample prices** (Admin → Custom cakes). WhatsApp opens with the enquiry summary and a link to the card image. |
| 10 | Clear loading indicator while pages load | ✅ | Plum progress bar at the top on every link click + a "Loading…" screen while a page is fetched. |
| 11 | Quick "add to basket" button next to ♥ on product cards (pop-up for required options) | ✅ | Adds instantly; pops up only when a size/option or ribbon colour must be chosen. |
| 12 | Bespoke hamper: budget only (no estimate); new base styles, contents, dietary, allergens, branded wrapping | ✅ | Budget card replaces the estimate; enquiry also opens WhatsApp to the team. |
| 13 | All enquiries go to +971 54 388 8102 (for testing) | ✅ | Set as the site WhatsApp/phone, corporate WhatsApp and cake-maker WhatsApp. The WhatsApp Business API isn't connected, so the customer's WhatsApp opens with the message pre-filled and they press Send. |
| 14 | Headings font → Higuen Elegant Serif | ✅ | Using **Bodoni Moda** (closest free match). The real font can be dropped in later; see `src/lib/fonts.ts`. |

## Log
- 2026-12-02: Chocolate product type added (DB migration `20261202090000_chocolate_type`), 4 chocolates seeded.
- 2026-12-02: Toppers/candles added to cake add-ons; old generic "Personalised topper" deactivated.
- 2026-12-02: Brand renamed in DB text (products, images, settings, category). Old sample emails in the admin email log were also renamed.
- 2026-12-02: Tested: cake & hamper enquiries via API, bouquet builder in a browser, mobile filter drawer, all shop pages load.

## Things to know
- Run this copy with `PORT=3200 npm run dev` (port 3000 = your lancavi server, 3100 = an old server from `C:\dev\monarch-website`).
- Enquiry-card links in WhatsApp messages use `NEXT_PUBLIC_SITE_URL` from `.env` (currently `http://localhost:3100`). The baker can only open them once the site is online at a real address.
- `npm test` currently can't start (Rollup's native module fails to load in this folder, likely OneDrive). Re-running `npm install` or moving the project out of OneDrive should fix it.

# Changes round 2: "changes_to_be_made.pdf" (2026-12-03)

| Change | Where |
|---|---|
| Full-height beige filter panel, square edges; Floward-style toolbar and four-across square cards | `components/listing`, `components/product/ProductCard.tsx` |
| Gift Sets / Gift Hampers renamed (menu, pages, database) | `messages/`, `prisma/seed-data.ts` |
| Equal category tiles; custom bouquet card on home page | `app/[locale]/page.tsx` |
| One slim banner everywhere; two buttons only on cakes, flowers, hampers | `components/ui/Banner.tsx`, `lib/shop-links.ts` |
| Custom cake: fruit, free colour picker, review card before WhatsApp | `components/custom/CakeEnquiryForm.tsx` |
| Baker WhatsApp +971 54 363 9718 (cake maker record only) | `scripts/update-2026-12.ts` |
| Bouquet builder: photo flowers and packaging, size note, scroll overlap fixed | `lib/bouquet.ts`, `components/custom/BouquetBuilder.tsx` |
| Cake add-ons, tags, sizes, picture arrows, bento / 1 kg filters | `lib/cake-addons.ts`, `components/product/CakeAddonPrompt.tsx` |
| New cakes and flowers; 46 older ones archived; June Flowers import switched off | `prisma/seed-catalogue.ts` |

Add-on prices, cake and flower prices, and inch sizes are samples. Flower, packaging, add-on and cake add-on pictures were generated in Canva.
`npx tsx scripts/update-2026-12.ts` applies all data changes to another database (safe to re-run).
