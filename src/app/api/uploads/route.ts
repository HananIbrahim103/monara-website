import { NextResponse, type NextRequest } from "next/server";
import { guard, jsonError } from "@/lib/http";
import { storeUpload, UploadError } from "@/lib/uploads";

/** Inspiration image upload (custom cake / hamper). JPG/PNG/WebP/HEIC, ≤ 8 MB, EXIF stripped. */
export async function POST(req: NextRequest) {
  const g = guard(req, { key: "uploads", limit: 20 });
  if (g) return g;
  const fd = await req.formData().catch(() => null);
  const file = fd?.get("file");
  if (!(file instanceof File)) return jsonError(400, "no_file");
  try {
    const { key, url } = await storeUpload(file, "inspiration");
    return NextResponse.json({ key, url });
  } catch (e) {
    return jsonError(422, e instanceof UploadError ? e.message : "upload_failed");
  }
}
