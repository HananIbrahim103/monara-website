# Brand implementation notes

## Inputs received
- `overall_aethetic_of_website.jpeg` (moodboard) — followed: velvet/embossed plum & olive, blurred florals, cream plinths, arches, fine brass lines.
- Hamper photography (19 images, mostly a Christmas collection) — used for 13 Monarch hamper products and the seasonal banner.
- **Not received:** the logo file and the colour-palette image referenced in the brief.

## Logo — recreated ⚠
Because no logo file was supplied, the wordmark was **recreated** to the brief's description: "MONARCH" in a high-contrast display serif (Cormorant Garamond SemiBold, OFL) over spaced sans "LUXURY BOUTIQUE" (Jost, OFL), cream on olive. Glyphs are converted to vector outlines (`scripts/brand-assets.ts`), so they render identically everywhere.
Outputs: `public/brand/monarch-wordmark-{cream,plum,olive}.svg`, `monarch-logo-olive.svg/png`, monogram favicon (`src/app/icon.svg`, `apple-icon.png`, 32/192/512 PNG), `og-default.png`.
**Action:** send the original logo (SVG/AI/PDF ideally). Replace the files above (or drop the SVG into `public/brand` and update `src/components/brand/Wordmark.tsx`).

## Colour tokens (`src/app/globals.css`)
Values follow the brief's approximations (palette image not received — re-sample when available):

| Token | Hex | Use |
|---|---|---|
| plum-700 | #4A1626 | headings, footer, hero velvet |
| olive-700 | #556340 | brand/header CTA, buttons (logo background approx.) |
| olive-600 | #4F5B3A | Olive Velvet |
| olive-400 | #8C8A45 | accent — decorative/large only (3.2:1 on cream) |
| brass-500/600 | #8A6A3A / #73552C | hairlines, ornaments, focus ring (600 for text) |
| cream-50/100/300 | #F7F2E8 / #EFE6D3 / #DCCDB4 | page, cards, borders |
| logo-cream | #F1E7C6 | text on olive/plum (5.4:1 on olive-700) |

## Typography — decision needed (brief item 7)
![Font options](./brand/font-options.png)

- **A · Cormorant Garamond** *(recommended, currently in use)* — tall, elegant Garamond capitals that echo the wordmark; editorial and calm; pairs with Jost UI text.
- **B · Playfair Display** — stronger contrast and weight, more "fashion magazine"; slightly heavier on mobile.

Switching is a one-line change in `src/lib/fonts.ts`. Arabic: Amiri (display) + IBM Plex Sans Arabic (UI).

## Moodboard application
Velvet grain + debossed tulip-stem motif (pure CSS/SVG, no image weight) on hero, olive bands and footer; arched image crops; thin brass hairlines and ornament; slow reveal and image zoom (disabled under `prefers-reduced-motion`); 4:5 product imagery.

## Photography notes
- `hamper1.jpeg` had a price/text overlay ("Supreme Gourmet Collection: 350 AED") → cropped automatically in the seed; AED 350 used as that product's price.
- `hamper7.jpeg` and `hamper11.jpeg` show **"MONÀRA BOUTIQUE"** branding. hamper11 was cropped (logo above the product); hamper7's logo is printed on the box lid → held in *needs review*, so "Noir Executive Box" stays hidden until you decide.
- Mini-cake photos are **temporary demo images** from Openverse (CC BY / BY-SA) with on-page credit — replace with your own photography before launch (`assets/seed/cakes/attribution.json`).
