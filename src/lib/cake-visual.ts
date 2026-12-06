/**
 * Simple, illustrative cake preview as an SVG string. Pure function (no DOM/React) so the
 * same drawing is used live in the custom-cake form and as the snapshot on the enquiry card.
 * It is a sketch of the customer's choices, not a promise of the final design.
 */

export interface CakeVisualInput {
  tiers: number;
  shape?: string | null; // Round | Square | Heart | Number / letter | Sculpted
  colours: string[]; // "Name (#RRGGBB)" or "#RRGGBB"
  finishSlug?: string | null; // buttercream | semi-naked | fondant | ganache-drip
  flavourSlug?: string | null;
  addons: string[]; // addon slugs (décor, toppers, candles)
  message?: string | null;
  topperText?: string | null;
}

const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

export function colourHex(c: string): string | null {
  const m = c.match(/#[0-9a-f]{6}\b/i);
  return m ? m[0] : null;
}

function shade(hex: string, amt: number) {
  const n = parseInt(hex.slice(1), 16);
  const ch = (v: number) => Math.max(0, Math.min(255, Math.round(v + amt * (amt < 0 ? v : 255 - v))));
  const r = ch((n >> 16) & 255);
  const g = ch((n >> 8) & 255);
  const b = ch(n & 255);
  return `#${((1 << 24) | (r << 16) | (g << 8) | b).toString(16).slice(1)}`;
}

const SPONGE: Record<string, string> = {
  "belgian-chocolate": "#5A3524",
  "red-velvet": "#8E2B2F",
  "pistachio-rose": "#B9C48F",
  lotus: "#C08A55",
  "salted-caramel": "#C99A5E",
};

/** Topper slugs → the words shown on the little gold sign in the preview. */
export const TOPPER_TEXT: Record<string, string> = {
  "topper-happy-birthday": "Happy Birthday",
  "topper-happy-anniversary": "Happy Anniversary",
  "topper-mr-mrs": "Mr & Mrs",
  "topper-congratulations": "Congrats",
  "topper-oh-baby": "Oh Baby",
  "topper-eid-mubarak": "Eid Mubarak",
  "topper-custom-name": "Your Name",
  "topper-number": "30",
  "topper-floral-crown": "",
  "topper-butterflies": "",
};

export function cakeSvg(i: CakeVisualInput, opts: { width?: number; background?: string } = {}) {
  const W = 400;
  const H = 440;
  const tiers = Math.max(1, Math.min(4, i.tiers || 1));
  const shape = (i.shape ?? "Round").toLowerCase();
  const fills = i.colours.map(colourHex).filter(Boolean) as string[];
  const base = fills[0] ?? "#F4ECDD";
  const finish = (i.finishSlug ?? "buttercream").replace(/^finish-/, "");
  const sponge = SPONGE[i.flavourSlug ?? ""] ?? "#E2BD80";
  const has = (s: string) => i.addons.includes(s);
  const out: string[] = [];

  // Stand
  out.push(`<ellipse cx="200" cy="412" rx="170" ry="16" fill="#000" opacity=".08"/>`);
  out.push(`<path d="M168 404 L178 436 L222 436 L232 404 Z" fill="#E6DAC2"/><rect x="150" y="432" width="100" height="6" rx="3" fill="#DCCDB4"/>`);
  out.push(`<ellipse cx="200" cy="402" rx="158" ry="14" fill="#EFE6D3" stroke="#C2A676" stroke-width="1.2"/>`);

  // Tier geometry (bottom → top)
  const totalH = tiers === 1 ? 130 : tiers === 2 ? 210 : tiers === 3 ? 270 : 300;
  const h = totalH / tiers;
  const widths = Array.from({ length: tiers }, (_, k) => 270 - k * (tiers > 2 ? 52 : 70));
  let y = 398;
  const geo: { x: number; w: number; top: number; bot: number; ry: number; col: string; accent: string }[] = [];
  widths.forEach((w, k) => {
    const col = fills.length ? fills[k % fills.length] : base;
    const accent = fills.length > 1 ? fills[(k + 1) % fills.length] : shade(col, -0.18);
    const ry = shape === "square" || shape.startsWith("number") ? 0 : w * 0.085;
    geo.push({ x: 200 - w / 2, w, top: y - h, bot: y, ry, col, accent });
    y -= h;
  });

  for (const g of geo) {
    const { x, w, top, bot, ry, col, accent } = g;
    const bodyCol = finish === "semi-naked" ? sponge : col;
    if (ry) {
      out.push(`<path d="M${x} ${top} L${x} ${bot} A${w / 2} ${ry} 0 0 0 ${x + w} ${bot} L${x + w} ${top} Z" fill="${bodyCol}"/>`);
    } else {
      out.push(`<rect x="${x}" y="${top}" width="${w}" height="${bot - top}" rx="3" fill="${bodyCol}"/>`);
    }
    if (finish === "semi-naked") {
      // thin crumb-coat over visible sponge layers
      out.push(`<rect x="${x}" y="${top}" width="${w}" height="${bot - top}" fill="${col}" opacity=".55"/>`);
      for (let l = 1; l < 3; l++) out.push(`<line x1="${x + 4}" x2="${x + w - 4}" y1="${top + ((bot - top) * l) / 3}" y2="${top + ((bot - top) * l) / 3}" stroke="${shade(col, 0.4)}" stroke-width="5" opacity=".7"/>`);
    }
    // soft side shading
    out.push(`<rect x="${x}" y="${top}" width="${w * 0.12}" height="${bot - top}" fill="#fff" opacity="${finish === "fondant" ? 0.22 : 0.12}"/>`);
    out.push(`<rect x="${x + w * 0.86}" y="${top}" width="${w * 0.14}" height="${bot - top}" fill="#000" opacity=".07"/>`);
    // top surface
    if (shape === "heart" && g === geo[geo.length - 1]) {
      const cx = x + w / 2;
      out.push(`<path d="M${cx} ${top + ry * 0.9} C ${cx - w * 0.55} ${top - ry * 0.2}, ${cx - w * 0.3} ${top - ry * 1.6}, ${cx} ${top - ry * 0.55} C ${cx + w * 0.3} ${top - ry * 1.6}, ${cx + w * 0.55} ${top - ry * 0.2}, ${cx} ${top + ry * 0.9} Z" fill="${shade(col, 0.12)}"/>`);
    } else if (ry) {
      out.push(`<ellipse cx="${x + w / 2}" cy="${top}" rx="${w / 2}" ry="${ry}" fill="${shade(col, 0.12)}"/>`);
    } else {
      out.push(`<rect x="${x}" y="${top - 4}" width="${w}" height="8" rx="2" fill="${shade(col, 0.12)}"/>`);
    }
    // piped border at the base of each tier
    const beads = Math.floor(w / 13);
    for (let b = 0; b < beads; b++) out.push(`<circle cx="${x + 7 + b * (w - 14) / Math.max(1, beads - 1)}" cy="${bot - 3}" r="4.6" fill="${accent}"/>`);
    // ganache drip
    if (finish === "ganache-drip") {
      const drip = "#4A2A1A";
      let d = `M${x} ${top}`;
      const n = Math.floor(w / 22);
      for (let s = 0; s <= n; s++) {
        const px = x + (s * w) / n;
        const len = 10 + ((s * 37) % 23);
        d += ` L${px - 5} ${top + 6} Q${px} ${top + len + 6} ${px + 5} ${top + 6}`;
      }
      d += ` L${x + w} ${top} Z`;
      out.push(`<path d="${d}" fill="${drip}"/>`);
      if (ry) out.push(`<ellipse cx="${x + w / 2}" cy="${top}" rx="${w / 2}" ry="${ry}" fill="${drip}"/>`);
    }
    // gold leaf flecks
    if (has("gold-leaf")) {
      for (let f = 0; f < 5; f++) {
        const fx = x + w * (0.15 + ((f * 0.19) % 0.7));
        const fy = top + (bot - top) * (0.2 + ((f * 0.27) % 0.6));
        out.push(`<path d="M${fx} ${fy} l7 -4 l5 6 l-6 5 l-8 -2 Z" fill="#C9A24A" opacity=".9"/>`);
      }
    }
  }

  const topG = geo[geo.length - 1];
  const botG = geo[0];
  const topY = topG.top;

  // Edible logo / print
  if (has("edible-logo")) out.push(`<circle cx="200" cy="${(botG.top + botG.bot) / 2}" r="${Math.min(26, (botG.bot - botG.top) / 2.6)}" fill="#fff" stroke="#C2A676" stroke-width="2"/><text x="200" y="${(botG.top + botG.bot) / 2 + 5}" text-anchor="middle" font-family="Georgia, serif" font-size="13" fill="#4A1626">LOGO</text>`);

  // Message on the cake (bottom tier, unless the logo is there)
  if (i.message?.trim() && !has("edible-logo")) {
    out.push(`<text x="200" y="${(botG.top + botG.bot) / 2 + 6}" text-anchor="middle" font-family="Georgia, 'Times New Roman', serif" font-style="italic" font-size="${Math.max(12, Math.min(20, 300 / Math.max(10, i.message.length)))}" fill="${shade(botG.col, -0.55)}">${esc(i.message.trim().slice(0, 34))}</text>`);
  }

  // Macaron crown
  if (has("macaron-crown")) {
    const n = Math.max(4, Math.floor(topG.w / 34));
    for (let m = 0; m < n; m++) {
      const mx = topG.x + 16 + (m * (topG.w - 32)) / (n - 1);
      const mc = ["#E8C4BD", "#A8B391", "#EFCFB4", "#C9A6D8"][m % 4];
      out.push(`<g transform="translate(${mx} ${topY - 6})"><ellipse rx="12" ry="5" cy="-4" fill="${mc}"/><rect x="-11" y="-3" width="22" height="3" fill="#FBF6EA"/><ellipse rx="12" ry="5" cy="2" fill="${mc}"/></g>`);
    }
  }

  // Flowers (fresh or sugar)
  const flower = (fx: number, fy: number, r: number, petal: string, centre: string) => {
    let g = "";
    for (let p = 0; p < 6; p++) {
      const a = (p * Math.PI) / 3;
      g += `<circle cx="${fx + Math.cos(a) * r * 0.62}" cy="${fy + Math.sin(a) * r * 0.62}" r="${r * 0.55}" fill="${petal}"/>`;
    }
    return g + `<circle cx="${fx}" cy="${fy}" r="${r * 0.38}" fill="${centre}"/>`;
  };
  if (has("fresh-flowers") || has("sugar-flowers")) {
    const sugar = has("sugar-flowers") && !has("fresh-flowers");
    const petals = sugar ? ["#FBF6EA", "#F2E4E6", "#EFE6D3"] : ["#7A1F35", "#C98B8B", "#E8C4BD"];
    out.push(`<path d="M${topG.x + topG.w * 0.18} ${topY - 4} q 20 -18 46 -6" stroke="#6E7E4E" stroke-width="3" fill="none"/>`);
    out.push(flower(topG.x + topG.w * 0.2, topY - 12, 13, petals[0], "#C9A24A"));
    out.push(flower(topG.x + topG.w * 0.34, topY - 6, 10, petals[1], "#C9A24A"));
    out.push(`<ellipse cx="${topG.x + topG.w * 0.1}" cy="${topY - 4}" rx="10" ry="4" fill="#6E7E4E" transform="rotate(-20 ${topG.x + topG.w * 0.1} ${topY - 4})"/>`);
    if (geo.length > 1) {
      const g2 = geo[geo.length - 2];
      out.push(flower(g2.x + g2.w * 0.82, g2.top + 4, 11, petals[2], "#C9A24A"));
      out.push(flower(g2.x + g2.w * 0.9, g2.top + 16, 8, petals[0], "#C9A24A"));
    } else {
      out.push(flower(topG.x + topG.w * 0.86, topG.top + (topG.bot - topG.top) * 0.55, 10, petals[2], "#C9A24A"));
    }
  }

  // Fruit, piled along the top edge
  const fruits = i.addons.filter((a) => a.startsWith("fruit-"));
  fruits.forEach((f, k) => {
    for (let b = 0; b < 7; b++) {
      const fx = topG.x + topG.w * (0.5 + 0.06 * k) + (b - 1) * Math.min(14, topG.w / 20);
      const fy = topY - 6 - (b % 2) * 7 - k * 5;
      if (f === "fruit-strawberries") out.push(`<path d="M${fx - 8} ${fy - 4} Q${fx - 8} ${fy + 9} ${fx} ${fy + 11} Q${fx + 8} ${fy + 9} ${fx + 8} ${fy - 4} Q${fx} ${fy - 11} ${fx - 8} ${fy - 4}Z" fill="#C8202F"/><path d="M${fx - 6} ${fy - 6} L${fx} ${fy - 10} L${fx + 6} ${fy - 6} L${fx} ${fy - 4}Z" fill="#5F7146"/><circle cx="${fx - 2}" cy="${fy + 2}" r=".9" fill="#F4D58A"/><circle cx="${fx + 3}" cy="${fy + 5}" r=".9" fill="#F4D58A"/>`);
      else if (f === "fruit-berries") out.push(`<circle cx="${fx}" cy="${fy}" r="6.5" fill="${["#3B4A7A", "#B5223F", "#2C1F3D"][b % 3]}"/><circle cx="${fx - 2}" cy="${fy - 2}" r="1.8" fill="#fff" opacity=".35"/>`);
      else out.push(b % 3 === 0 ? `<ellipse cx="${fx}" cy="${fy}" rx="9" ry="10" fill="#4B2545"/><ellipse cx="${fx}" cy="${fy + 1}" rx="6" ry="7" fill="#C8556A"/>` : `<path d="M${fx} ${fy - 6} q4 -10 10 -12" stroke="#5F7146" stroke-width="1.2" fill="none"/><circle cx="${fx}" cy="${fy}" r="6.5" fill="#7A0F22"/><circle cx="${fx - 2}" cy="${fy - 2}" r="1.8" fill="#fff" opacity=".4"/>`);
    }
  });

  // Candles
  const candleSlugs = i.addons.filter((a) => a.startsWith("candle-"));
  if (candleSlugs.length) {
    const kind = candleSlugs[0];
    const n = kind === "candle-number-gold" ? 2 : kind === "candle-sparkler" ? 3 : 5;
    for (let c = 0; c < n; c++) {
      const cx = 200 + (c - (n - 1) / 2) * (kind === "candle-number-gold" ? 30 : 20);
      if (kind === "candle-number-gold") {
        out.push(`<text x="${cx}" y="${topY - 6}" text-anchor="middle" font-family="Georgia, serif" font-size="40" font-weight="bold" fill="#C9A24A" stroke="#8A6A3A" stroke-width=".8">${c === 0 ? 3 : 0}</text>`);
        out.push(`<path d="M${cx} ${topY - 52} q 4 6 0 10 q -4 -4 0 -10 Z" fill="#F2A33A"/>`);
      } else {
        const ch = kind === "candle-tall-taper" ? 46 : 30;
        const stripe = kind === "candle-pearl" ? "#F4F1EA" : kind === "candle-spiral-gold" ? "#C9A24A" : kind === "candle-sparkler" ? "#9AA0A6" : "#E8C4BD";
        out.push(`<rect x="${cx - 2.5}" y="${topY - ch}" width="5" height="${ch - 2}" rx="2" fill="${stripe}" stroke="${shade(stripe, -0.25)}" stroke-width=".6"/>`);
        out.push(kind === "candle-sparkler" ? `<g stroke="#F2C94C" stroke-width="1.4"><line x1="${cx}" y1="${topY - ch - 2}" x2="${cx - 7}" y2="${topY - ch - 10}"/><line x1="${cx}" y1="${topY - ch - 2}" x2="${cx + 7}" y2="${topY - ch - 10}"/><line x1="${cx}" y1="${topY - ch - 2}" x2="${cx}" y2="${topY - ch - 13}"/></g>` : `<path d="M${cx} ${topY - ch - 12} q 4 6 0 10 q -4 -4 0 -10 Z" fill="#F2A33A"/>`);
      }
    }
  }

  // Topper
  const topper = i.addons.find((a) => a.startsWith("topper-"));
  if (topper) {
    const text = i.topperText?.trim() || TOPPER_TEXT[topper] || "";
    const sy = topY - (candleSlugs.length ? 70 : 52);
    if (topper === "topper-floral-crown") {
      for (let f = 0; f < 5; f++) out.push(flower(170 + f * 15, sy + 22 - Math.abs(f - 2) * 5, 8, ["#E8C4BD", "#FBF6EA", "#C98B8B"][f % 3], "#C9A24A"));
    } else if (topper === "topper-butterflies") {
      for (let f = 0; f < 3; f++) out.push(`<g transform="translate(${178 + f * 22} ${sy + 10 - f * 6})" fill="#C9A24A"><ellipse cx="-5" rx="6" ry="9" transform="rotate(-20)"/><ellipse cx="5" rx="6" ry="9" transform="rotate(20)"/></g><line x1="${178 + f * 22}" y1="${sy + 18 - f * 6}" x2="${178 + f * 22}" y2="${topY - 2}" stroke="#C9A24A" stroke-width="1.2"/>`);
    } else {
      const tw = Math.min(190, Math.max(70, text.length * 10.5));
      out.push(`<line x1="${200 - tw / 3}" y1="${sy + 14}" x2="${200 - tw / 3}" y2="${topY - 2}" stroke="#C9A24A" stroke-width="2"/><line x1="${200 + tw / 3}" y1="${sy + 14}" x2="${200 + tw / 3}" y2="${topY - 2}" stroke="#C9A24A" stroke-width="2"/>`);
      out.push(`<text x="200" y="${sy + 8}" text-anchor="middle" font-family="Georgia, 'Times New Roman', serif" font-style="italic" font-size="${text.length > 12 ? 18 : 22}" fill="#B8913E" stroke="#8A6A3A" stroke-width=".5">${esc(text)}</text>`);
    }
  }

  // Crop empty sky above small cakes (keeps at least a little headroom)
  const headroom = topper ? (candleSlugs.length ? 100 : 80) : candleSlugs.length ? 70 : has("fresh-flowers") || has("sugar-flowers") || has("macaron-crown") || fruits.length ? 45 : 30;
  const y0 = Math.max(0, Math.min(140, Math.floor(topY - headroom)));
  const vh = H - y0;
  const w = opts.width ?? W;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 ${y0} ${W} ${vh}" width="${w}" height="${Math.round((w * vh) / W)}" style="max-width:100%;height:auto">${opts.background ? `<rect y="${y0}" width="${W}" height="${vh}" fill="${opts.background}"/>` : ""}${out.join("")}</svg>`;
}
