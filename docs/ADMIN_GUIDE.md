# Admin user guide

Sign in at **/admin** (seed account `admin@monarch.local` — change the password immediately; create named staff accounts per person).

| Area | What you do there |
|---|---|
| **Dashboard** | Revenue, orders in progress, open enquiries, quotes, leads, images to review, hidden products, partner changes. The *Before go-live* box lists every placeholder still live. |
| **Orders** | Filter by status. Open an order to move it through *Received → Proof pending → Approved → In production → Packed → Dispatched → Delivered* (or *Issue*). Dispatched/Delivered email the customer (and WhatsApp if they opted in). Add "received by" for proof of delivery. Download the tax invoice PDF. Partner items show their routing status. |
| **Custom enquiries** | Cake & hamper enquiries with flags (rush, allergen, corporate, custom flavour). Open a cake enquiry to see the card and inspiration photos, *Chat with customer* on WhatsApp, update status, enter the **confirmed** final price, and create a Stripe payment link (deposit or full). Resend the card to the cake maker. Every action is in the audit trail. Cake-maker accounts only see enquiries routed to them. |
| **Corporate quotes** | Requests from the quote form, sample requests and hamper enquiries. Download the logo, set status (new → contacted → proposal sent → won/lost). |
| **Leads & callbacks** | Contact form, callback requests (with the customer's timezone) and newsletter sign-ups. |
| **Products** | Edit name (EN/AR), price, sample-price flag, status, availability (honest *limited* stock), lead time, same-day eligibility, corporate minimum, halal/allergen info, SEO. A product can only be *active* with at least one approved image. |
| **Image review** | Keyboard-first grid. ←/→ move · **A** approve · **R** reject · **N** needs review · **P** primary · Space select · Shift+A/R bulk · [ ] reorder. Only approved images appear on the site; approving the first image of a hidden product publishes it. |
| **Partner sync** | Record June Flowers' written permission, choose the adapter (switch to *WooCommerce REST* once they give API keys), set default markup, partner cutoff and fulfilment contacts. Run a sync (limit for a quick batch; blank = full catalogue incl. removal detection). Review price/stock/removal diffs, add markup rules (product > category > default), edit the category mapping, read run logs. |
| **Delivery** | Fees, free-delivery thresholds, same-day cutoffs, lead hours, daily capacity per emirate; untick *sample values* once real. Add blackout dates. |
| **Content** | Scheduled seasonal banners, testimonials (only real, consented — placeholders cannot be approved), policies (EN/AR; untick *needs legal review* after sign-off). |
| **Analytics** | Funnels, custom-cake funnel, quote pipeline, contact clicks by channel, top searches, revenue by source; CSV export. |
| **Email & WhatsApp log** | Every email (rendered preview) and WhatsApp attempt with status — useful before providers are connected. |
| **Settings** | Contact details & numbers (single source of truth), hours, business/TRN/VAT/bank, features (concierge name, demo mode), cake pricing engine, delivery buffer. Data-erasure tool for PDPL/GDPR requests. |
| **Audit log** | Who changed what and when. |

Custom cake configuration (flavours, fillings, sizes, add-ons, makers & routing) is seeded with sample values and currently edited via the database/seed (`prisma/seed-data.ts`); a dedicated admin screen is on the Phase 2 list.
