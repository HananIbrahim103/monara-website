/**
 * Build-a-bouquet: flower catalogue (SAMPLE prices per stem), flower meanings, packaging,
 * and the live bouquet preview, composed from photographs in public/images/flowers and /packaging.
 */

export interface FlowerColour {
  key: string;
  name: string;
  hex: string;
  /** Traditional (Victorian floriography) meaning for this colour, if it differs from the flower's default. */
  meaning?: string;
}
export interface Flower {
  slug: string;
  name: string;
  nameAr: string;
  priceFils: number; // per stem — SAMPLE
  size: number; // relative head size in the preview (1 = rose)
  colours: FlowerColour[];
  meaning: string; // traditional meaning
  international: string; // how it's read around the world
  filler?: boolean;
}

export const FLOWERS: Flower[] = [
  {
    slug: "rose",
    name: "Rose",
    nameAr: "ورد",
    priceFils: 1200,
    size: 1,
    colours: [
      { key: "red", name: "Red", hex: "#A3162B", meaning: "Love and passion" },
      { key: "pink", name: "Pink", hex: "#E58DA6", meaning: "Gratitude and admiration" },
      { key: "white", name: "White", hex: "#F6F1E7", meaning: "Purity and new beginnings" },
      { key: "peach", name: "Peach", hex: "#F2B694", meaning: "Appreciation and sincerity" },
      { key: "yellow", name: "Yellow", hex: "#F2CF4A", meaning: "Friendship and joy" },
    ],
    meaning: "Love in all its forms",
    international: "Recognised almost everywhere as the flower of love; in the Middle East roses also stand for hospitality and honour.",
  },
  {
    slug: "peony",
    name: "Peony",
    nameAr: "فاوانيا",
    priceFils: 2800,
    size: 1.35,
    colours: [
      { key: "blush", name: "Blush", hex: "#F3C3C8" },
      { key: "coral", name: "Coral", hex: "#F0846E" },
      { key: "white", name: "White", hex: "#FAF5EC" },
      { key: "magenta", name: "Magenta", hex: "#B23A72" },
    ],
    meaning: "Prosperity, romance and a happy marriage",
    international: "In China the peony is the 'king of flowers' — a symbol of wealth and honour; in the West, a wish for a happy marriage.",
  },
  {
    slug: "tulip",
    name: "Tulip",
    nameAr: "توليب",
    priceFils: 1000,
    size: 0.9,
    colours: [
      { key: "pink", name: "Pink", hex: "#EE9BB5", meaning: "Affection and caring" },
      { key: "red", name: "Red", hex: "#C8283A", meaning: "Perfect love" },
      { key: "yellow", name: "Yellow", hex: "#F4CE45", meaning: "Cheerful thoughts" },
      { key: "white", name: "White", hex: "#F7F3EA", meaning: "Forgiveness and respect" },
      { key: "purple", name: "Purple", hex: "#7D4A9E", meaning: "Royalty and elegance" },
    ],
    meaning: "Perfect, enduring love",
    international: "Treasured across Türkiye and Persia as a symbol of paradise on earth; in the Netherlands, of spring and renewal.",
  },
  {
    slug: "hydrangea",
    name: "Hydrangea",
    nameAr: "هيدرانجيا",
    priceFils: 3000,
    size: 1.55,
    colours: [
      { key: "blue", name: "Blue", hex: "#8FA9D6" },
      { key: "white", name: "White", hex: "#F3F1EA" },
      { key: "pink", name: "Pink", hex: "#E7B3C7" },
    ],
    meaning: "Heartfelt gratitude and understanding",
    international: "In Japan hydrangeas say 'thank you for understanding'; elsewhere they celebrate abundance and grace.",
  },
  {
    slug: "ranunculus",
    name: "Ranunculus",
    nameAr: "رانونكولوس",
    priceFils: 1400,
    size: 0.95,
    colours: [
      { key: "peach", name: "Peach", hex: "#F5B89A" },
      { key: "pink", name: "Pink", hex: "#F0A6B8" },
      { key: "white", name: "White", hex: "#F8F4EA" },
      { key: "burgundy", name: "Burgundy", hex: "#7A1F35" },
    ],
    meaning: "Radiant charm — 'you are charming'",
    international: "A Persian favourite once called the 'Persian buttercup'; today a symbol of attraction and admiration.",
  },
  {
    slug: "lily",
    name: "Lily",
    nameAr: "زنبق",
    priceFils: 1800,
    size: 1.2,
    colours: [
      { key: "white", name: "White", hex: "#FBF7EE", meaning: "Purity and renewal" },
      { key: "pink", name: "Pink (Stargazer)", hex: "#E46D96", meaning: "Ambition and prosperity" },
    ],
    meaning: "Purity, renewal and devotion",
    international: "Used in celebrations of new beginnings worldwide; in China lilies are a classic wedding flower for '100 years of love'.",
  },
  {
    slug: "orchid",
    name: "Orchid",
    nameAr: "أوركيد",
    priceFils: 3500,
    size: 1.1,
    colours: [
      { key: "white", name: "White", hex: "#FBF8F2" },
      { key: "purple", name: "Purple", hex: "#9B5BA8" },
      { key: "pink", name: "Pink", hex: "#E7A1C8" },
    ],
    meaning: "Luxury, strength and rare beauty",
    international: "A symbol of refinement and fertility in many cultures; in Chinese tradition, of integrity and nobility.",
  },
  {
    slug: "carnation",
    name: "Carnation",
    nameAr: "قرنفل",
    priceFils: 800,
    size: 0.85,
    colours: [
      { key: "pink", name: "Pink", hex: "#EE9CB2", meaning: "A mother's undying love" },
      { key: "red", name: "Red", hex: "#B71C34", meaning: "Deep love and admiration" },
      { key: "white", name: "White", hex: "#F7F4EC", meaning: "Pure love and good luck" },
    ],
    meaning: "Fascination and devoted love",
    international: "The flower of Mother's Day in many countries, and of national pride in Spain and Portugal.",
  },
  {
    slug: "lisianthus",
    name: "Lisianthus",
    nameAr: "ليزيانثوس",
    priceFils: 1200,
    size: 0.85,
    colours: [
      { key: "white", name: "White", hex: "#F8F5EE" },
      { key: "lavender", name: "Lavender", hex: "#B9A2D8" },
      { key: "purple", name: "Purple", hex: "#6E3C8E" },
    ],
    meaning: "Appreciation and charisma",
    international: "A modern wedding favourite for lifelong bonds and gratitude.",
  },
  {
    slug: "sunflower",
    name: "Sunflower",
    nameAr: "دوار الشمس",
    priceFils: 1400,
    size: 1.3,
    colours: [{ key: "yellow", name: "Golden", hex: "#F2B705" }],
    meaning: "Adoration, loyalty and warmth",
    international: "Seen as a symbol of good fortune and long life in China, and of hope and positivity around the world.",
  },
  {
    slug: "gerbera",
    name: "Gerbera",
    nameAr: "جربيرا",
    priceFils: 900,
    size: 1,
    colours: [
      { key: "pink", name: "Pink", hex: "#EF7FA0" },
      { key: "orange", name: "Orange", hex: "#F28A3A" },
      { key: "yellow", name: "Yellow", hex: "#F7CF3B" },
      { key: "white", name: "White", hex: "#F8F5EE" },
    ],
    meaning: "Cheerfulness and innocence",
    international: "A happy, uncomplicated flower — given worldwide to brighten someone's day.",
  },
  {
    slug: "calla",
    name: "Calla lily",
    nameAr: "كالا",
    priceFils: 2000,
    size: 0.9,
    colours: [
      { key: "white", name: "White", hex: "#FBF7EC" },
      { key: "burgundy", name: "Burgundy", hex: "#5E1A2E" },
      { key: "yellow", name: "Yellow", hex: "#F3D25B" },
    ],
    meaning: "Magnificence and beauty",
    international: "An emblem of elegance for weddings and celebrations; in some traditions also of rebirth.",
  },
  {
    slug: "babys-breath",
    name: "Baby's breath",
    nameAr: "جيبسوفيلا",
    priceFils: 600,
    size: 0.9,
    filler: true,
    colours: [{ key: "white", name: "White", hex: "#FFFFFF" }],
    meaning: "Everlasting love and innocence",
    international: "A traditional wedding filler symbolising pure, lasting love.",
  },
  {
    slug: "eucalyptus",
    name: "Eucalyptus",
    nameAr: "أوكالبتوس",
    priceFils: 600,
    size: 1,
    filler: true,
    colours: [{ key: "silver", name: "Silver dollar", hex: "#8FA6A0" }],
    meaning: "Protection and healing",
    international: "Associated with well-being and abundance; its scent is said to calm and restore.",
  },
];

export const PACKAGING = [
  { key: "round-box", name: "Round box", nameAr: "صندوق دائري", priceFils: 7500 },
  { key: "square-box", name: "Square box", nameAr: "صندوق مربع", priceFils: 7500 },
  { key: "wrap", name: "Paper-wrapped bouquet", nameAr: "باقة ملفوفة بالورق", priceFils: 3500 },
  { key: "vase", name: "In a vase", nameAr: "في مزهرية", priceFils: 12000 },
] as const;
export type PackagingKey = (typeof PACKAGING)[number]["key"];

export const BOUQUET_OCCASIONS: { label: string; labelAr: string; slug: string | null }[] = [
  { label: "Birthday", labelAr: "عيد ميلاد", slug: "birthday" },
  { label: "Anniversary", labelAr: "ذكرى سنوية", slug: "anniversary" },
  { label: "Love & romance", labelAr: "حب ورومانسية", slug: "valentines" },
  { label: "Congratulations", labelAr: "تهانينا", slug: "congratulations" },
  { label: "Thank you", labelAr: "شكرًا", slug: "thank-you" },
  { label: "Get well", labelAr: "تمنيات بالشفاء", slug: "get-well" },
  { label: "New baby", labelAr: "مولود جديد", slug: "new-baby" },
  { label: "Mother's Day", labelAr: "عيد الأم", slug: "mothers-day" },
  { label: "Sympathy", labelAr: "مواساة", slug: null },
  { label: "Just because", labelAr: "بدون مناسبة", slug: null },
];

export interface Stem {
  flower: string; // slug
  colour: string; // colour key
  qty: number;
}

export const flowerBySlug = (slug: string) => FLOWERS.find((f) => f.slug === slug);

export function bouquetPrice(stems: Stem[], packaging: PackagingKey) {
  const flowers = stems.reduce((s, x) => s + (flowerBySlug(x.flower)?.priceFils ?? 0) * x.qty, 0);
  const pack = PACKAGING.find((p) => p.key === packaging)?.priceFils ?? 0;
  return { flowersFils: flowers, packagingFils: pack, totalFils: flowers + pack };
}

/** Meaning lines for the card: one per flower/colour chosen. */
export function meanings(stems: Stem[]) {
  const seen = new Set<string>();
  const out: { title: string; meaning: string; international: string }[] = [];
  for (const s of stems) {
    const f = flowerBySlug(s.flower);
    const c = f?.colours.find((x) => x.key === s.colour);
    if (!f || !c || seen.has(`${f.slug}-${c.key}`)) continue;
    seen.add(`${f.slug}-${c.key}`);
    out.push({ title: f.colours.length > 1 ? `${c.name} ${f.name.toLowerCase()}` : f.name, meaning: c.meaning ?? f.meaning, international: f.international });
  }
  return out;
}

// ───────────────────────── Preview ─────────────────────────

/** Cut-out photograph of one bloom (transparent background). */
export const flowerPhoto = (slug: string, colour: string) => `/images/flowers/${slug}-${colour}.webp`;

/** Blooms photographed side-on keep upright; face-on blooms are turned for variety. */
const UPRIGHT = new Set(["tulip", "calla", "orchid", "eucalyptus", "babys-breath"]);

/** Live bouquet preview: the chosen stems, as photographs, arranged above the chosen packaging. */
export function bouquetSvg(stems: Stem[], packaging: PackagingKey) {
  const W = 400;
  const H = 520;
  const GOLD = "#D9BC7A";
  const heads: { src: string; slug: string; size: number; filler: boolean }[] = [];
  for (const s of stems) {
    const f = flowerBySlug(s.flower);
    if (!f || !f.colours.some((x) => x.key === s.colour)) continue;
    for (let q = 0; q < s.qty; q++) heads.push({ src: flowerPhoto(f.slug, s.colour), slug: f.slug, size: f.size, filler: Boolean(f.filler) });
  }
  const MAX = 48; // cap the drawing; the order still holds every stem
  const shown = heads.length > MAX ? heads.filter((_, k) => k % Math.ceil(heads.length / MAX) === 0) : heads;
  // Deal the blooms out type by type so colours and big heads are spread across the bouquet
  const groups = new Map<string, typeof shown>();
  for (const h of shown) groups.set(h.src, [...(groups.get(h.src) ?? []), h]);
  const ranked = [...groups.values()].flatMap((g) => g.map((h, k) => ({ h, at: (k + 0.5) / g.length + (h.filler ? 0.35 : 0) }))).sort((x, y) => x.at - y.at);
  const order = ranked.map((x) => x.h);
  const n = order.length;
  const wrap = packaging === "wrap";
  const rx = 62 + Math.min(96, n * 4.6);
  const ry = 44 + Math.min(72, n * 3.4);
  const base = n ? Math.max(20, Math.min(38, 150 / Math.sqrt(n + 1))) : 26;

  // Packaging grows with the arrangement
  const ratio = { "round-box": 751 / 562, "square-box": 694 / 649, wrap: 800 / 568, vase: 800 / 432 }[packaging];
  const pw = packaging === "vase" ? 118 + rx * 0.16 : wrap ? rx * 1.5 + 70 : 130 + rx * 0.62;
  const ph = Math.min(pw * ratio, wrap ? 370 : 270);
  const w = ph / ratio;
  const px = 200 - w / 2;
  const py = H - 18 - ph;
  const rim = py + ph * { "round-box": 0.06, "square-box": 0.1, wrap: 0.1, vase: 0.02 }[packaging];
  const cy = rim - ry * (wrap ? 0.3 : 0.28);
  const half = wrap ? Math.min(rx, w * 0.5) : rx;

  const parts: string[] = [
    `<defs><filter id="bq-shadow" x="-30%" y="-30%" width="160%" height="160%"><feDropShadow dx="0" dy="2" stdDeviation="2.2" flood-color="#2b2220" flood-opacity=".32"/></filter><clipPath id="bq-lip-${Math.round(w)}"><path d="M${px - 4} ${py + ph * 0.085} L${px + w * 0.58} ${py + ph * 0.163} L${px + w + 4} ${py + ph * 0.094} L${px + w + 4} ${H} L${px - 4} ${H} Z"/></clipPath></defs>`,
    `<ellipse cx="200" cy="${H - 16}" rx="${w * 0.45}" ry="8" fill="#000" opacity=".13"/>`,
  ];
  const pack = `<image href="/images/packaging/${packaging}.webp" x="${px.toFixed(1)}" y="${py.toFixed(1)}" width="${w.toFixed(1)}" height="${ph.toFixed(1)}" preserveAspectRatio="none"/>`;
  if (n && packaging === "vase") for (let k = -2; k <= 2; k++) parts.push(`<path d="M${200 + k * 5} ${rim + 12} Q${200 + k * 16} ${cy + 24} ${200 + k * rx * 0.36} ${cy}" stroke="#5F7146" stroke-width="4" fill="none"/>`);
  parts.push(pack);

  // Greenery tucked around the blooms
  if (n)
    for (let k = 0; k < 13; k++) {
      const a = (k / 13) * Math.PI * 2;
      const x = 200 + Math.cos(a) * half * 0.96;
      const y = cy - ry * 0.12 + Math.sin(a) * ry * 0.62;
      const deg = (a * 180) / Math.PI + ((k * 23) % 30) - 15;
      parts.push(`<g transform="translate(${x.toFixed(1)} ${y.toFixed(1)}) rotate(${deg.toFixed(0)})"><path d="M-22 0 Q-4 -15 26 0 Q-4 15 -22 0Z" fill="${k % 3 ? "#54703F" : "#6F8A55"}"/><path d="M-20 0 L24 0" stroke="#3E5530" stroke-width="1"/></g>`);
    }

  // Blooms on a golden-angle spiral, painted back to front (fillers first) so each one stays visible
  order
    .map((h, k) => {
      const rr = Math.sqrt((k + 0.5) / n);
      const a = k * 2.399963;
      return { h, k, x: 200 + Math.cos(a) * half * rr, y: cy - ry * 0.5 * (1 - rr * rr) + Math.sin(a) * rr * ry * 0.62 };
    })
    .sort((p, q) => Number(q.h.filler) - Number(p.h.filler) || p.y - q.y)
    .forEach(({ h, k, x, y }) => {
      const d = base * (0.55 + h.size * 0.45) * (h.filler ? 1.45 : 1) * 2.2;
      const turn = UPRIGHT.has(h.slug) ? Math.max(-35, Math.min(35, (x - 200) * 0.3)) : (k * 47) % 360;
      parts.push(`<image href="${h.src}" x="${(-d / 2).toFixed(1)}" y="${(-d / 2).toFixed(1)}" width="${d.toFixed(1)}" height="${d.toFixed(1)}" filter="url(#bq-shadow)" transform="translate(${x.toFixed(1)} ${y.toFixed(1)}) rotate(${turn.toFixed(0)})"/>`);
    });

  // Paper wrap: the front sheet folds over the lower blooms, so it reads as a hand-tied bouquet
  if (wrap) {
    parts.push(`<g clip-path="url(#bq-lip-${Math.round(w)})">${pack}</g>`);
    if (n) parts.push(`<path d="M${px + 2} ${py + ph * 0.09} L${px + w * 0.58} ${py + ph * 0.163} L${px + w - 2} ${py + ph * 0.099}" stroke="#2f3a1f" stroke-opacity=".35" stroke-width="2" fill="none"/>`);
  }
  const ty = { "round-box": 0.6, "square-box": 0.58, wrap: 0.42, vase: 0.66 }[packaging];
  const ts = w * { "round-box": 0.11, "square-box": 0.06, wrap: 0.06, vase: 0.12 }[packaging];
  const tx = packaging === "square-box" ? px + w * 0.21 : wrap ? 208 : 200;
  parts.push(`<text x="${tx}" y="${py + ph * ty}" text-anchor="middle" font-family="Georgia, 'Times New Roman', serif" font-size="${ts.toFixed(1)}" letter-spacing="${(ts * 0.14).toFixed(1)}" fill="${GOLD}">MONÀRA</text>`);
  if (!n) parts.push(`<text x="200" y="${rim - 24}" text-anchor="middle" font-family="Georgia, serif" font-style="italic" font-size="18" fill="#8A6A3A">Add flowers to begin…</text>`);

  const top = Math.max(0, Math.min(190, Math.floor(n ? cy - ry - base * 1.9 : rim - 60)));
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 ${top} ${W} ${H - top}" width="100%" style="max-width:100%;height:auto">${parts.join("")}</svg>`;
}
