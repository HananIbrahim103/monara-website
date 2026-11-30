# QA checklist

Automated: `npm test` (30 unit tests: pricing, VAT, markup, tiers, bundles, cake/hamper estimates, delivery cutoffs/lead/blackouts/capacity/slots, business hours) and `npm run test:e2e` (browse → basket → checkout → order; product JSON-LD; custom cake → card → WhatsApp; corporate quote; quick-contact on desktop & mobile; admin flow).

## Manual — every release
**Storefront**
- [ ] Home on 390px, 768px, 1440px: no horizontal scroll; hero CTAs; trust strip; arches; carousels swipe
- [ ] EN ↔ عربي toggle keeps the page; Arabic is RTL (nav, breadcrumbs, arrows, forms, prices); no letter-spacing on Arabic
- [ ] Mega-menu opens on hover and keyboard; mobile drawer accordions; Escape closes
- [ ] Filters update URL and results; empty state offers WhatsApp
- [ ] Product: gallery swipe/keyboard/lightbox zoom; variant changes price; card preview updates live; delivery block per emirate; "Ask about this gift" pre-fills product name + URL
- [ ] Cart: qty/variant edit, remove, free-delivery progress, mobile checkout bar
- [ ] Checkout: required/optional marked; earliest date enforced; slots change with date; multi-recipient assignment; totals incl. VAT before paying; demo/Stripe payment; order page timeline
- [ ] Custom cake: progress saved on refresh; image upload (JPG/PNG/HEIC, >8MB rejected); estimate changes with size/tiers/add-ons; date before earliest blocked; consent required; card + WhatsApp link
- [ ] Corporate quote with logo (PNG/PDF); auto-reply in outbox
- [ ] Quick contact: floating WhatsApp (desktop) minimisable; mobile bar; header panel (WhatsApp, call, email, callback, consultation, quote); online indicator vs configured hours
- [ ] Cookie banner: essential only / accept / choose; GA loads only after analytics consent

**Accessibility (WCAG 2.2 AA)**
- [ ] Keyboard-only run through header, product, checkout; visible brass focus rings; skip link
- [ ] Screen reader labels on icon buttons; form labels; alt text; `prefers-reduced-motion` disables motion
- [ ] Contrast: body/ink & plum on cream ≥ 7:1, olive buttons ≥ 5:1; olive-400 used decoratively only

**Performance**
- [ ] Lighthouse mobile on home & product: LCP < 2.5s on production build/CDN; images AVIF/WebP via next/image

**Admin**
- [ ] Login/logout; role restrictions (cake maker sees only own enquiries)
- [ ] Image review shortcuts; publish rule (product hidden without approved image)
- [ ] Partner sync gated in production; diffs; mapping edits applied on next sync
- [ ] Order status → customer email; tax invoice PDF
- [ ] Settings change reflects across header/footer/contact immediately
