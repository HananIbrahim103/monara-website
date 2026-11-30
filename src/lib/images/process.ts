/**
 * Rendition pipeline: consistent 4:5 (product cards/gallery) and 1:1 (thumbnails, feeds),
 * metadata stripped (sharp drops EXIF/GPS by default), gentle background-tone
 * normalisation only when it's clearly safe (light, near-neutral backgrounds with a cast).
 * next/image then serves AVIF/WebP at responsive widths from these masters.
 */
import sharp from "sharp";
import crypto from "node:crypto";
import { storage } from "../storage";
import type { ImageMetrics } from "./analyze";

export interface Renditions {
  storageKey: string;
  url4x5: string;
  url1x1: string;
  width: number;
  height: number;
}

function normaliseOps(img: sharp.Sharp, m?: ImageMetrics) {
  // Safe tone normalisation: light, low-saturation background with a mild cast → neutralise slightly.
  if (m && m.borderBrightness > 200 && m.borderSaturation < 0.15 && m.colourCast > 6 && m.colourCast < 25) {
    return img.modulate({ saturation: 0.97 }).normalise({ lower: 1, upper: 99 });
  }
  return img;
}

export async function makeRenditions(
  input: Buffer,
  keyPrefix: string,
  opts: { metrics?: ImageMetrics; focus?: "attention" | "entropy" | "centre" } = {},
): Promise<Renditions> {
  const hash = crypto.createHash("sha1").update(input).digest("hex").slice(0, 12);
  const base = `${keyPrefix}/${hash}`;
  const position = opts.focus === "centre" ? "centre" : opts.focus === "entropy" ? sharp.strategy.entropy : sharp.strategy.attention;
  const st = storage();

  const src = sharp(input).rotate(); // honour EXIF orientation, then EXIF is dropped on output
  const original = await src.clone().resize({ width: 2000, height: 2000, fit: "inside", withoutEnlargement: true }).webp({ quality: 88 }).toBuffer();
  const four5 = await normaliseOps(src.clone().resize({ width: 1200, height: 1500, fit: "cover", position }), opts.metrics)
    .webp({ quality: 84, smartSubsample: true })
    .toBuffer();
  const square = await normaliseOps(src.clone().resize({ width: 1080, height: 1080, fit: "cover", position }), opts.metrics)
    .webp({ quality: 84, smartSubsample: true })
    .toBuffer();

  await st.put(`${base}-orig.webp`, original, "image/webp");
  const url4x5 = await st.put(`${base}-4x5.webp`, four5, "image/webp");
  const url1x1 = await st.put(`${base}-1x1.webp`, square, "image/webp");
  const meta = await sharp(input).metadata();
  return { storageKey: `${base}-orig.webp`, url4x5, url1x1, width: meta.width ?? 0, height: meta.height ?? 0 };
}
