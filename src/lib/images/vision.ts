/**
 * Optional vision-model classifier for image curation (enabled when ANTHROPIC_API_KEY is set
 * and IMAGE_VISION_ENABLED=true). Refines the deterministic score for things pixels can't
 * judge: logos/watermarks, hands/people, clutter, "does it feel premium".
 */
import Anthropic from "@anthropic-ai/sdk";
import sharp from "sharp";

export interface VisionVerdict {
  premium_fit: number; // 0–10
  text_overlay: boolean;
  watermark_or_third_party_logo: boolean;
  people_or_hands: "none" | "styled" | "distracting";
  collage_or_banner: boolean;
  cluttered: boolean;
  reason: string;
}

const RUBRIC = `You are curating product photography for Monarch, a luxury gifting boutique in the UAE
(aesthetic: cream, olive, plum; editorial, calm, botanical, premium).
Question: "Is this a clean, premium, well-lit product photo suitable for a luxury boutique with a cream/olive/plum aesthetic?"
Return ONLY compact JSON with keys:
premium_fit (0-10), text_overlay (bool: captions, prices, promo text drawn on the image — NOT product packaging labels),
watermark_or_third_party_logo (bool: a shop/brand logo or watermark overlaid on the photo or printed prominently on gift packaging that is not the product's own brand),
people_or_hands ("none"|"styled"|"distracting"), collage_or_banner (bool), cluttered (bool), reason (<=20 words).`;

export function visionEnabled() {
  return Boolean(process.env.ANTHROPIC_API_KEY) && process.env.IMAGE_VISION_ENABLED === "true";
}

export async function classify(input: Buffer): Promise<VisionVerdict | null> {
  if (!visionEnabled()) return null;
  const client = new Anthropic();
  const small = await sharp(input).rotate().resize({ width: 768, withoutEnlargement: true }).jpeg({ quality: 80 }).toBuffer();
  const res = await client.messages.create({
    model: process.env.ANTHROPIC_VISION_MODEL ?? "claude-haiku-5-5",
    max_tokens: 300,
    messages: [
      {
        role: "user",
        content: [
          { type: "image", source: { type: "base64", media_type: "image/jpeg", data: small.toString("base64") } },
          { type: "text", text: RUBRIC },
        ],
      },
    ],
  });
  const text = res.content.map((c) => (c.type === "text" ? c.text : "")).join("");
  const json = text.match(/\{[\s\S]*\}/)?.[0];
  if (!json) return null;
  try {
    return JSON.parse(json) as VisionVerdict;
  } catch {
    return null;
  }
}

/** Merge a vision verdict into the deterministic verdict. */
export function mergeVision<T extends { status: string; score: number; reasons: string[]; flags: string[] }>(v: T, vis: VisionVerdict | null): T {
  if (!vis) return v;
  const out = { ...v, reasons: [...v.reasons], flags: [...v.flags] };
  out.score = Math.round(out.score * 0.6 + vis.premium_fit * 10 * 0.4);
  if (vis.watermark_or_third_party_logo) {
    out.flags.push("logo_or_watermark");
    out.reasons.push("Vision: logo/watermark detected");
    out.status = "rejected";
  }
  if (vis.collage_or_banner) {
    out.flags.push("collage");
    out.status = "rejected";
  }
  if (vis.text_overlay) {
    out.flags.push("text_overlay");
    if (out.status === "approved") out.status = "needs_review";
  }
  if (vis.people_or_hands === "distracting" && out.status === "approved") out.status = "needs_review";
  if (vis.cluttered && out.status === "approved") out.status = "needs_review";
  out.reasons.push(`Vision: ${vis.reason}`);
  return out;
}
