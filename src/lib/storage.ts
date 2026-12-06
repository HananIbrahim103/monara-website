/**
 * Object storage adapter.
 *  - "local": writes to ./public/media (dev / single-VPS). URLs: /media/<key>
 *  - "s3": any S3-compatible store (Cloudflare R2, AWS S3). URLs: MEDIA_PUBLIC_BASE_URL/<key>
 * We never hotlink external images: every image shown on the site is a copy we own.
 */
import fs from "node:fs/promises";
import path from "node:path";

export interface Storage {
  put(key: string, body: Buffer, contentType: string): Promise<string>;
  publicUrl(key: string): string;
  delete(key: string): Promise<void>;
}

class LocalStorage implements Storage {
  root = path.resolve(process.cwd(), "public/media");
  async put(key: string, body: Buffer) {
    const file = path.join(this.root, key);
    await fs.mkdir(path.dirname(file), { recursive: true });
    await fs.writeFile(file, body);
    return this.publicUrl(key);
  }
  publicUrl(key: string) {
    return `/media/${key.split(path.sep).join("/")}`;
  }
  async delete(key: string) {
    await fs.rm(path.join(this.root, key), { force: true });
  }
}

class S3Storage implements Storage {
  private clientPromise = import("@aws-sdk/client-s3").then(
    ({ S3Client }) =>
      new S3Client({
        region: process.env.S3_REGION ?? "auto",
        endpoint: process.env.S3_ENDPOINT || undefined,
        credentials: {
          accessKeyId: process.env.S3_ACCESS_KEY_ID!,
          secretAccessKey: process.env.S3_SECRET_ACCESS_KEY!,
        },
      }),
  );
  bucket = process.env.S3_BUCKET!;
  async put(key: string, body: Buffer, contentType: string) {
    const { PutObjectCommand } = await import("@aws-sdk/client-s3");
    const client = await this.clientPromise;
    await client.send(
      new PutObjectCommand({ Bucket: this.bucket, Key: key, Body: body, ContentType: contentType, CacheControl: "public, max-age=31536000, immutable" }),
    );
    return this.publicUrl(key);
  }
  publicUrl(key: string) {
    return `${process.env.MEDIA_PUBLIC_BASE_URL!.replace(/\/$/, "")}/${key}`;
  }
  async delete(key: string) {
    const { DeleteObjectCommand } = await import("@aws-sdk/client-s3");
    const client = await this.clientPromise;
    await client.send(new DeleteObjectCommand({ Bucket: this.bucket, Key: key }));
  }
}

let instance: Storage | null = null;
export function storage(): Storage {
  if (!instance) instance = process.env.STORAGE_DRIVER === "s3" ? new S3Storage() : new LocalStorage();
  return instance;
}
