# Phased plan & status

Legend: ✅ done · 🟡 partial / demo-grade · ⏳ planned

## Phase 1 — launch core
| Item | Status | Notes |
|---|---|---|
| Design system & brand (tokens, textures, typography, logo variants, favicon, OG) | ✅ | Logo **recreated** (no source file supplied) — see BRAND.md |
| Homepage (all 13 sections in brief order) | ✅ | Testimonials show only as labelled placeholders in demo mode |
| Navigation (mega-menu desktop, drawer mobile, search, account, wishlist, cart, EN/عربي, Contact) | ✅ | |
| Category / sub-category / collection / occasion / search listings, budget & audience filters | ✅ | |
| Product page (gallery+lightbox, variants, tiers, delivery block, card preview, complete-the-gift, reviews (real only), related, recently viewed, JSON-LD) | ✅ | Bundle *builder* UI ⏳ (bundles exist as products with admin price rule) |
| Partner sync + image curation + Image Review | ✅ | First batch of 40 imported; report in docs/reports |
| Cart & checkout (guest, multi-recipient, date/slot, gift message, PO, invoice details) + Stripe | ✅ | Address autocomplete (Google Places) ⏳ — needs API key |
| Delivery logic (zones, fees, cutoffs, slots, blackout, capacity, partner cutoffs) | ✅ | Sample values flagged |
| Quick-contact system (sticky WhatsApp, mobile bar, header panel, callback, online indicator, contextual messages) | ✅ | |
| Contact page (desks, form, callback, hours, map, QR) | ✅ | |
| Admin basics | ✅ | Product *create* form & image upload in admin ⏳ (edit exists) |
| Policies (marked for legal review), FAQ, About | ✅ | |
| SEO (metadata, sitemap, robots, canonical, hreflang, JSON-LD Org/LocalBusiness/Product/FAQ/Breadcrumb) & i18n | ✅ | |

## Phase 2
| Item | Status |
|---|---|
| Custom cake enquiry + WhatsApp hand-off, card, routing, status, quote-to-order payment link | ✅ (pulled forward — core feature) |
| Custom hamper enquiry → card → team WhatsApp → corporate quote | ✅ |
| Corporate hub & quote system (form, logo upload, auto-reply, admin pipeline, catalogue PDF) | ✅ |
| Invoices: quotation / proforma / tax PDF (TRN placeholders, configurable VAT) | ✅ (order-based) |
| Bulk recipient upload (CSV/Excel template, row validation, preview) | ⏳ — `RecipientList` model + papaparse in place |
| Branding proofs (logo placement mockup, approve/request changes via secure link) | ⏳ — `BrandingProof` model in place |
| Accounts (customer & corporate portal, saved addresses/recipients, reorder, approvals) | ⏳ — auth, roles, magic-link tokens in place |
| Wishlist sync to account, back-in-stock opt-in | 🟡 guest wishlist + share link done |
| Reviews submission & moderation | 🟡 display (approved only) done; submission ⏳ |
| Bundle builder | ⏳ |

## Phase 3
| Item | Status |
|---|---|
| AI concierge "Layla" (Claude tool use: search_products, get_product, check_delivery, get_policy, start_quote, start_cake_enquiry, add_to_cart, handoff) | 🟡 rule-based preview grounded in catalogue; teaser + demo prompts done |
| Style consultation, campaign planner, gifting calendar & reminders | ⏳ |
| Analytics dashboard | 🟡 funnels, contact clicks, searches, revenue by source, CSV export |
| A/B testing | 🟡 model + hook documented |
| Loyalty / referral | ⏳ (feature flag `loyaltyEnabled` = false) |
| Card-message helper (AI) | ⏳ |
