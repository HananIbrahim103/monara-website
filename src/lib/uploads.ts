/**
 * Secure upload handling (logos, inspiration photos).
 *  - size limit, allow-list by *content* (magic bytes), not by filename
 *  - raster images are re-encoded with sharp → strips EXIF/GPS and neutralises payloads
 *  - SVG is rejected (script risk); PDF allowed for logos (stored as-is, served as attachment)
 *  - HEIC accepted where libvips supports it, converted to JPEG
 *  - random keys; production should use a private bucket + signed URLs (docs/ARCHITECTURE.md)
 * Virus scanning: hook `scanBuffer` up to ClamAV / a cloud AV API in production.
 */
import crypto from "node:crypto";
import sharp from "sharp";
import { storage } from "./storage";

export const MAX_UPLOAD_BYTES = 8 * 1024 * 1024;

export class UploadError extends Error {}

async function scanBuffer(buf: Buffer) {
  // Placeholder for AV scanning (e.g. ClamAV via clamd, or a cloud scanning API).
  if (process.env.AV_SCAN_URL) {
    const res = await fetch(process.env.AV_SCAN_URL, { method: "POST", body: new Uint8Array(buf) });
    if (!res.ok) throw new UploadError("file_rejected_by_scanner");
  }
}

export async function storeUpload(file: File, prefix: string, opts: { allowPdf?: boolean } = {}) {
  if (file.size > MAX_UPLOAD_BYTES) throw new UploadError("file_too_large");
  const buf = Buffer.from(await file.arrayBuffer());
  await scanBuffer(buf);
  const id = crypto.randomBytes(12).toString("hex");

  if (opts.allowPdf && buf.subarray(0, 5).toString() === "%PDF-") {
    const url = await storage().put(`uploads/${prefix}/${id}.pdf`, buf, "application/pdf");
    return { key: `uploads/${prefix}/${id}.pdf`, url, kind: "pdf" as const };
  }
  let meta: sharp.Metadata;
  try {
    meta = await sharp(buf).metadata();
  } catch {
    throw new UploadError("unsupported_file");
  }
  if (!meta.format || !["jpeg", "png", "webp", "heif", "avif", "gif", "tiff"].includes(meta.format)) throw new UploadError("unsupported_file");
  const keepAlpha = meta.format === "png" || meta.hasAlpha;
  const out = await sharp(buf).rotate().resize({ width: 2400, height: 2400, fit: "inside", withoutEnlargement: true })[keepAlpha ? "png" : "jpeg"]({ quality: 88 }).toBuffer();
  const ext = keepAlpha ? "png" : "jpg";
  const key = `uploads/${prefix}/${id}.${ext}`;
  const url = await storage().put(key, out, keepAlpha ? "image/png" : "image/jpeg");
  return { key, url, kind: "image" as const };
}
