/**
 * Custom cake enquiry: estimate, design summary, enquiry card rendering and cake-maker routing.
 * Never auto-confirms a price or date — every estimate is labelled as such.
 */
import sharp from "sharp";
import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import Anthropic from "@anthropic-ai/sdk";
import { db } from "./db";
import { estimateCake } from "./pricing";
import { cakeLeadHours, dubaiParts, addDays } from "./delivery";
import { getSettings } from "./settings";
import { storage } from "./storage";
import { formatAED } from "./money";
import { WORDMARK } from "@/components/brand/wordmark-paths";

export interface CakeInput {
  flavourSlug?: string | null;
  customFlavour?: string | null;
  fillingSlug?: string | null;
  finishSlug?: string | null;
  sizeSlug: string;
  tiers: number;
  addons: string[];
  fulfilment: "delivery" | "pickup";
  emirate?: string | null;
  date?: string | null;
}

export async function cakeConfig() {
  const [flavours, fillings, sizes, addons, s] = await Promise.all([
    db.cakeFlavour.findMany({ where: { active: true }, orderBy: { sortOrder: "asc" } }),
    db.cakeFilling.findMany({ where: { active: true }, orderBy: { name: "asc" } }),
    db.cakeSize.findMany({ where: { active: true }, orderBy: { sortOrder: "asc" } }),
    db.cakeAddon.findMany({ where: { active: true }, orderBy: { priceFils: "asc" } }),
    getSettings(),
  ]);
  return { flavours, fillings, sizes, addons, pricing: s.cakePricing };
}

export async function computeCakeEstimate(i: CakeInput) {
  const cfg = await cakeConfig();
  const size = cfg.sizes.find((s) => s.slug === i.sizeSlug) ?? cfg.sizes[1];
  const flavour = cfg.flavours.find((f) => f.slug === i.flavourSlug);
  const perKg = flavour?.pricePerKgFils ?? Math.max(...cfg.flavours.map((f) => f.pricePerKgFils)); // custom flavour → top rate
  const filling = cfg.fillings.find((f) => f.slug === i.fillingSlug);
  const finish = cfg.fillings.find((f) => f.slug === i.finishSlug);
  const addons = cfg.addons.filter((a) => i.addons.includes(a.slug));
  const zone = i.fulfilment === "delivery" && i.emirate ? await db.deliveryZone.findUnique({ where: { emirate: i.emirate } }) : null;
  const lead = cakeLeadHours(size.leadHours, i.tiers, addons.length);
  const earliest = dubaiParts(new Date(Date.now() + lead * 3_600_000)).date;
  const rush = Boolean(i.date && i.date < addDays(earliest, 1));
  const est = estimateCake({
    pricePerKgFils: perKg,
    kg: size.kg,
    tiers: i.tiers,
    fillingFils: filling?.priceFils,
    finishFils: finish?.priceFils,
    addons: addons.map((a) => ({ priceFils: a.priceFils, complexity: a.complexity })),
    deliveryFils: zone?.feeFils,
    rush,
    config: cfg.pricing,
  });
  return { ...est, earliest, leadHours: lead, rush, size, flavour, filling, finish, addons, tooEarly: Boolean(i.date && i.date < earliest) };
}

/** Design summary: Claude (if configured) reconciles free text + images with structured choices; else a template. */
export async function designSummary(e: {
  description?: string | null;
  occasion?: string | null;
  flavour: string;
  size: string;
  tiers: number;
  shape?: string | null;
  colours: string[];
  theme?: string | null;
  message?: string | null;
  addons: string[];
  dietary: string[];
  imageUrls: string[];
}) {
  const structured = `${e.tiers > 1 ? `${e.tiers}-tier ` : ""}${e.shape ?? "round"} ${e.size} cake, ${e.flavour}${e.colours.length ? `, palette ${e.colours.join(" / ")}` : ""}${e.theme ? `, theme “${e.theme}”` : ""}${e.addons.length ? `, with ${e.addons.join(", ")}` : ""}${e.message ? `, message “${e.message}”` : ""}${e.dietary.length ? `. Dietary: ${e.dietary.join(", ")}` : ""}.`;
  if (!process.env.ANTHROPIC_API_KEY) {
    const uncertain: string[] = [];
    if (e.description && /gold|metallic|sugar flower|tier|drip|figure|portrait/i.test(e.description)) uncertain.push("Customer describes detailed decoration — confirm feasibility and price with the customer.");
    if (e.dietary.length) uncertain.push(`Dietary request (${e.dietary.join(", ")}) — confirm the recipe can genuinely meet it.`);
    if (e.imageUrls.length) uncertain.push(`${e.imageUrls.length} inspiration image(s) attached — review before quoting.`);
    return `${structured}${e.description ? `\nCustomer brief: “${e.description.slice(0, 600)}”` : ""}${uncertain.length ? `\nTo confirm: ${uncertain.join(" ")}` : ""}`;
  }
  try {
    const client = new Anthropic();
    const content: Anthropic.MessageParam["content"] = [];
    for (const u of e.imageUrls.slice(0, 3)) {
      const p = u.startsWith("/") ? path.join(process.cwd(), "public", u) : null;
      if (p && fs.existsSync(p)) {
        const b = await sharp(fs.readFileSync(p)).resize({ width: 768, withoutEnlargement: true }).jpeg({ quality: 75 }).toBuffer();
        content.push({ type: "image", source: { type: "base64", media_type: "image/jpeg", data: b.toString("base64") } });
      }
    }
    content.push({
      type: "text",
      text: `You write design briefs for a cake maker at a luxury UAE boutique. Structured selections: ${structured}\nCustomer's own words: "${e.description ?? ""}".\nWrite a clear, concise design description (max 90 words) the cake maker can act on, reconciling the text and any images with the selections. Then a line starting "To confirm:" listing anything uncertain or possibly infeasible (e.g. "customer asked for X, confirm feasibility"). Never state prices or dates. Plain text only.`,
    });
    const res = await client.messages.create({ model: process.env.ANTHROPIC_MODEL ?? "claude-sonnet-5-5", max_tokens: 400, messages: [{ role: "user", content }] });
    return res.content.map((c) => (c.type === "text" ? c.text : "")).join("").trim() || structured;
  } catch {
    return structured;
  }
}

const escXml = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

function wrap(text: string, max: number) {
  const words = text.split(/\s+/);
  const lines: string[] = [];
  let line = "";
  for (const w of words) {
    if ((line + " " + w).trim().length > max) {
      lines.push(line.trim());
      line = w;
    } else line += " " + w;
  }
  if (line.trim()) lines.push(line.trim());
  return lines;
}

/** Branded Cake Enquiry Card (PNG) — shared on screen, by email and on WhatsApp. */
export async function renderEnquiryCard(c: {
  kind: "cake" | "hamper";
  reference: string;
  customer: string;
  contact: string;
  requested: string;
  rows: [string, string][];
  estimate: string;
  summary: string;
  flags: string[];
  imageFiles: string[];
}) {
  const W = 1080;
  const rowsSvg = c.rows
    .map(
      ([k, v], i) =>
        `<text x="80" y="${520 + i * 46}" font-family="Helvetica, Arial" font-size="20" fill="#5F5450" letter-spacing="2">${escXml(k.toUpperCase())}</text><text x="380" y="${520 + i * 46}" font-family="Georgia, serif" font-size="25" fill="#2B2220">${escXml(v.slice(0, 52))}</text>`,
    )
    .join("");
  const sy = 520 + c.rows.length * 46 + 60;
  const summaryLines = wrap(c.summary.replace(/\n/g, " "), 70).slice(0, 9);
  const summarySvg = summaryLines.map((l, i) => `<text x="80" y="${sy + 70 + i * 34}" font-family="Georgia, serif" font-size="23" fill="#2B2220">${escXml(l)}</text>`).join("");
  const fy = sy + 70 + summaryLines.length * 34 + 40;
  const flagsSvg = c.flags
    .map((f, i) => `<rect x="${80 + i * 230}" y="${fy}" width="215" height="44" rx="22" fill="#4A1626"/><text x="${80 + i * 230 + 107}" y="${fy + 29}" text-anchor="middle" font-family="Helvetica, Arial" font-size="17" fill="#F1E7C6" letter-spacing="1">${escXml(f.toUpperCase())}</text>`)
    .join("");
  const thumbsY = fy + (c.flags.length ? 80 : 10);
  const H = thumbsY + (c.imageFiles.length ? 260 : 40) + 120;
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}">
  <rect width="${W}" height="${H}" fill="#F7F2E8"/>
  <rect x="24" y="24" width="${W - 48}" height="${H - 48}" fill="none" stroke="#C2A676" stroke-width="2"/>
  <rect x="0" y="0" width="${W}" height="200" fill="#556340"/>
  <g transform="translate(${(W - WORDMARK.width * 0.62) / 2} 46) scale(0.62)" fill="#F1E7C6"><path d="${WORDMARK.main}"/><path d="${WORDMARK.sub}"/></g>
  <text x="80" y="275" font-family="Helvetica, Arial" font-size="20" fill="#8A6A3A" letter-spacing="5">${c.kind === "cake" ? "CAKE ENQUIRY CARD" : "HAMPER ENQUIRY CARD"}</text>
  <text x="80" y="335" font-family="Georgia, serif" font-size="46" fill="#4A1626">${escXml(c.reference)}</text>
  <text x="80" y="385" font-family="Helvetica, Arial" font-size="22" fill="#2B2220">${escXml(c.customer)} · ${escXml(c.contact)}</text>
  <text x="80" y="420" font-family="Helvetica, Arial" font-size="20" fill="#5F5450">Requested for ${escXml(c.requested)}</text>
  <rect x="80" y="445" width="${W - 160}" height="1" fill="#C2A676"/>
  ${rowsSvg}
  <rect x="80" y="${sy - 30}" width="${W - 160}" height="1" fill="#C2A676"/>
  <text x="80" y="${sy + 20}" font-family="Helvetica, Arial" font-size="20" fill="#8A6A3A" letter-spacing="3">ESTIMATE (SUBJECT TO CONFIRMATION)</text>
  <text x="${W - 80}" y="${sy + 22}" text-anchor="end" font-family="Georgia, serif" font-size="34" fill="#4A1626">${escXml(c.estimate)}</text>
  ${summarySvg}
  ${flagsSvg}
  <text x="80" y="${H - 60}" font-family="Helvetica, Arial" font-size="17" fill="#5F5450">Estimate only — final design, price and date are confirmed by Monarch before any payment.</text>
</svg>`;
  const thumbs = await Promise.all(
    c.imageFiles.slice(0, 4).map(async (f, i) => ({
      input: await sharp(f).resize(220, 220, { fit: "cover" }).png().toBuffer(),
      left: 80 + i * 240,
      top: thumbsY,
    })),
  );
  const png = await sharp(Buffer.from(svg)).composite(thumbs).png({ compressionLevel: 9 }).toBuffer();
  const key = `enquiries/${c.kind}/${c.reference}-${crypto.randomBytes(6).toString("hex")}.png`;
  const url = await storage().put(key, png, "image/png");
  return { key, url, png };
}

export function enquiryEstimateLabel(min: number, max: number, locale = "en") {
  return `${formatAED(min, locale)} – ${formatAED(max, locale)}`;
}

/** Pick a cake maker using simple routing rules ({emirates:[], minKg, maxKg}). */
export async function routeCakeMaker(emirate?: string | null, kg?: number) {
  const makers = await db.cakeMaker.findMany({ where: { active: true } });
  const fits = makers.filter((m) => {
    const r = (m.routing ?? {}) as { emirates?: string[]; minKg?: number; maxKg?: number };
    if (r.emirates?.length && emirate && !r.emirates.includes(emirate)) return false;
    if (r.minKg && kg && kg < r.minKg) return false;
    if (r.maxKg && kg && kg > r.maxKg) return false;
    return true;
  });
  return fits[0] ?? makers[0] ?? null;
}
