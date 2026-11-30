/**
 * Partner catalogue sync (June Flowers and future partners).
 *
 *   adapter → upsert products → category/occasion mapping → markup → change diffs
 *          → image curation (download → score → dedupe → renditions) → publish rule
 *
 * Publish rule: a partner product is only visible when it has ≥1 APPROVED image.
 * Removal: only detected on a full (unlimited) run — products not seen are hidden.
 */
import { db } from "../db";
import { createAdapter } from "./adapters";
import type { PartnerProduct } from "./types";
import { partnerRetailPrice } from "../pricing";
import { slugify, stripHtml, scrubBrand, truncate } from "../text";
import { analyze, dHash, hamming } from "../images/analyze";
import { classify, mergeVision } from "../images/vision";
import { makeRenditions } from "../images/process";
import { audit } from "../audit";
import type { ProductSource } from "@prisma/client";

const BRAND_PATTERNS = [/june\s*flowers?(\.ae)?/gi, /juneflowers(\.ae)?/gi, /\bjune\s+(team|florists?|uae)\b/gi];
const MAX_IMAGES_PER_PRODUCT = 8;

export interface SyncOptions {
  sourceKey: string;
  trigger: "manual" | "schedule" | "seed";
  limit?: number;
  actor?: string;
  log?: (s: string) => void;
}

export interface SyncStats {
  fetched: number;
  created: number;
  updated: number;
  unchanged: number;
  removed: number;
  priceChanges: number;
  stockChanges: number;
  imagesSeen: number;
  imagesApproved: number;
  imagesRejected: number;
  imagesNeedsReview: number;
  imagesDuplicate: number;
  imagesFailed: number;
  productsPublished: number;
  productsAwaitingImage: number;
}

export function syncGate(source: { enabled: boolean; writtenPermissionConfirmed: boolean }) {
  const prod = process.env.NODE_ENV === "production";
  const flag = process.env.PARTNER_SYNC_ENABLED === "true";
  if (prod && !(flag && source.writtenPermissionConfirmed)) {
    return {
      ok: false as const,
      reason: "Partner sync is disabled in production until PARTNER_SYNC_ENABLED=true AND written permission is recorded in Admin → Partner sync.",
    };
  }
  return { ok: true as const };
}

export async function runPartnerSync(opts: SyncOptions) {
  const log = opts.log ?? ((s: string) => console.log(`[partner-sync] ${s}`));
  const source = await db.partnerSource.findUniqueOrThrow({
    where: { key: opts.sourceKey },
    include: { mappings: { include: { category: true } }, markupRules: true },
  });
  const gate = syncGate(source);
  if (!gate.ok) throw new Error(gate.reason);

  const run = await db.partnerSyncRun.create({ data: { sourceId: source.id, trigger: opts.trigger, status: "running" } });
  const lines: string[] = [];
  const say = (s: string) => {
    lines.push(`${new Date().toISOString()} ${s}`);
    log(s);
  };
  const stats: SyncStats = {
    fetched: 0, created: 0, updated: 0, unchanged: 0, removed: 0, priceChanges: 0, stockChanges: 0,
    imagesSeen: 0, imagesApproved: 0, imagesRejected: 0, imagesNeedsReview: 0, imagesDuplicate: 0, imagesFailed: 0,
    productsPublished: 0, productsAwaitingImage: 0,
  };

  const adapter = createAdapter(source);
  const seen = new Set<string>();
  const mappingBySlug = new Map(source.mappings.map((m) => [m.partnerCategory, m]));
  const occasions = new Map((await db.occasion.findMany()).map((o) => [o.slug, o.id]));

  try {
    // Make sure every partner category has a (possibly empty) mapping row for admins to fill in
    try {
      const cats = await adapter.listCategories();
      for (const c of cats) {
        if (!mappingBySlug.has(c.slug)) {
          const m = await db.partnerCategoryMapping.create({
            data: { sourceId: source.id, partnerCategory: c.slug, partnerName: c.name },
            include: { category: true },
          });
          mappingBySlug.set(c.slug, m);
        }
      }
    } catch (e) {
      say(`category list unavailable: ${(e as Error).message}`);
    }

    for await (const p of adapter.listProducts({ limit: opts.limit, onProgress: say })) {
      stats.fetched++;
      seen.add(p.id);
      try {
        await upsertProduct(p);
      } catch (e) {
        say(`✗ ${p.name}: ${(e as Error).message}`);
      }
    }

    if (!opts.limit) {
      const gone = await db.product.findMany({
        where: { partnerSourceId: source.id, partnerRemovedAt: null, partnerProductId: { notIn: [...seen] } },
      });
      for (const g of gone) {
        await db.product.update({ where: { id: g.id }, data: { partnerRemovedAt: new Date(), status: "hidden" } });
        await db.partnerProductChange.create({ data: { runId: run.id, productId: g.id, kind: "removed", before: { name: g.name } } });
        stats.removed++;
      }
    }

    const all = await db.product.findMany({
      where: { partnerSourceId: source.id, partnerRemovedAt: null },
      select: { status: true },
    });
    stats.productsPublished = all.filter((x) => x.status === "active").length;
    stats.productsAwaitingImage = all.filter((x) => x.status === "draft").length;

    await db.partnerSyncRun.update({
      where: { id: run.id },
      data: { status: stats.imagesFailed > 0 ? "partial" : "success", finishedAt: new Date(), stats: stats as never, log: lines.join("\n") },
    });
    await audit(opts.actor ?? "system", "partner_sync", "PartnerSource", source.id, { runId: run.id, ...stats });
    say(`done: ${JSON.stringify(stats)}`);
    return { runId: run.id, stats };
  } catch (e) {
    say(`FAILED: ${(e as Error).message}`);
    await db.partnerSyncRun.update({ where: { id: run.id }, data: { status: "failed", finishedAt: new Date(), stats: stats as never, log: lines.join("\n") } });
    throw e;
  }

  // ───────────────────────── helpers ─────────────────────────
  async function upsertProduct(p: PartnerProduct) {
    const mapped = p.categories.map((c) => mappingBySlug.get(c.slug)).filter((m) => m && !m.ignore);
    const categoryIds = [...new Set(mapped.map((m) => m!.categoryId).filter(Boolean) as string[])];
    const categorySlugs = mapped.map((m) => m!.category?.slug).filter(Boolean) as string[];
    const occasionIds = [...new Set(mapped.map((m) => (m!.occasionSlug ? occasions.get(m!.occasionSlug) : undefined)).filter(Boolean) as string[])];

    const existing = await db.product.findUnique({
      where: { partnerSourceId_partnerProductId: { partnerSourceId: source.id, partnerProductId: p.id } },
      include: { images: true },
    });

    const retail = partnerRetailPrice(
      p.priceFils,
      { productId: existing?.id, categorySlugs, defaultMarkupPct: source.defaultMarkupPct },
      source.markupRules.map((r) => ({ scope: r.scope as "category" | "product", scopeId: r.scopeId, markupPct: r.markupPct, roundTo: r.roundTo })),
    );

    const short = scrubBrand(stripHtml(p.shortDescriptionHtml), BRAND_PATTERNS);
    const long = scrubBrand(stripHtml(p.descriptionHtml), BRAND_PATTERNS);
    const isCare = /care/i.test(long.slice(0, 40));
    const name = scrubBrand(p.name, BRAND_PATTERNS);
    const isCake = p.categories.some((c) => /cake/.test(c.slug));

    const data = {
      name,
      shortDescription: truncate(short || name, 280),
      description: isCare ? short : long || short,
      careInfo: isCare ? long.replace(/^FLOWER CARE:\s*/i, "") : null,
      sku: p.sku ?? null,
      partnerUrl: p.url,
      partnerPriceFils: p.priceFils,
      priceFils: retail,
      availability: p.inStock ? ("in_stock" as const) : ("unavailable" as const),
      cutoffOverride: source.cutoffTime,
      emiratesServed: source.emiratesServed,
      partnerLastSyncedAt: new Date(),
      partnerRemovedAt: null,
    };

    let productId: string;
    if (!existing) {
      let slug = slugify(name) || `partner-${p.id}`;
      if (await db.product.findUnique({ where: { slug } })) slug = `${slug}-${p.id}`;
      const created = await db.product.create({
        data: {
          ...data,
          slug,
          type: isCake ? "cake" : "flowers",
          status: "draft",
          source: source.key as ProductSource,
          audience: "both",
          sameDayEligible: true,
          leadTimeHours: 0,
          halal: null,
          partnerSourceId: source.id,
          partnerProductId: p.id,
          suitableFor: [],
          dietary: [],
          categories: { create: categoryIds.map((categoryId) => ({ categoryId })) },
          occasions: { create: occasionIds.map((occasionId) => ({ occasionId })) },
          bestSeller: p.categories.some((c) => c.slug === "best-sellers"),
          newArrival: p.categories.some((c) => c.slug.startsWith("new-arrivals")),
        },
      });
      productId = created.id;
      stats.created++;
      await db.partnerProductChange.create({ data: { runId: run.id, productId, kind: "created", after: { name, partnerPriceFils: p.priceFils, priceFils: retail } } });
    } else {
      productId = existing.id;
      const changes: { kind: string; before: unknown; after: unknown }[] = [];
      if (existing.partnerPriceFils !== p.priceFils) {
        changes.push({ kind: "price", before: { partnerPriceFils: existing.partnerPriceFils, priceFils: existing.priceFils }, after: { partnerPriceFils: p.priceFils, priceFils: retail } });
        stats.priceChanges++;
      }
      if (existing.availability !== data.availability) {
        changes.push({ kind: "stock", before: { availability: existing.availability }, after: { availability: data.availability } });
        stats.stockChanges++;
      }
      if (existing.name !== name) changes.push({ kind: "content", before: { name: existing.name }, after: { name } });
      for (const c of changes) await db.partnerProductChange.create({ data: { runId: run.id, productId, kind: c.kind, before: c.before as never, after: c.after as never } });
      await db.product.update({
        where: { id: productId },
        data: {
          ...data,
          // keep staff-chosen price if they've set a product-level override (priceFils only follows partner when a rule applies)
          categories: { connectOrCreate: categoryIds.map((categoryId) => ({ where: { productId_categoryId: { productId, categoryId } }, create: { categoryId } })) },
        },
      });
      if (changes.length) stats.updated++;
      else stats.unchanged++;
    }

    await curateImages(productId, p, existing?.images ?? []);
    await applyPublishRule(productId);
  }

  async function curateImages(productId: string, p: PartnerProduct, existingImages: { sourceUrl: string | null; phash: string | null }[]) {
    const known = new Set(existingImages.map((i) => i.sourceUrl));
    const hashes = existingImages.map((i) => i.phash).filter(Boolean) as string[];
    let order = existingImages.length;
    for (const img of p.images.slice(0, MAX_IMAGES_PER_PRODUCT)) {
      if (known.has(img.src)) continue;
      stats.imagesSeen++;
      try {
        const buf = await adapter.fetchImage(img.src);
        const hash = await dHash(buf);
        if (hashes.some((h) => hamming(h, hash) <= 4)) {
          stats.imagesDuplicate++;
          continue;
        }
        hashes.push(hash);
        let verdict = await analyze(buf, { preferLightBackground: true });
        verdict = mergeVision(verdict, await classify(buf).catch(() => null));
        // Rejected images are recorded (for audit) but not stored as renditions.
        const r = verdict.status === "rejected" ? null : await makeRenditions(buf, `partner/${source.key}/${p.id}`, { metrics: verdict.metrics });
        await db.productImage.create({
          data: {
            productId,
            status: verdict.status,
            score: verdict.score,
            reason: verdict.reasons.join("; "),
            metrics: verdict.metrics as never,
            phash: hash,
            source: source.key,
            sourceUrl: img.src,
            attribution: `${source.name} (partner catalogue)`,
            storageKey: r?.storageKey,
            url4x5: r?.url4x5,
            url1x1: r?.url1x1,
            width: verdict.metrics.width,
            height: verdict.metrics.height,
            alt: p.name,
            sortOrder: order++,
          },
        });
        if (verdict.status === "approved") stats.imagesApproved++;
        else if (verdict.status === "rejected") stats.imagesRejected++;
        else stats.imagesNeedsReview++;
      } catch (e) {
        stats.imagesFailed++;
        say(`image failed ${img.src}: ${(e as Error).message}`);
      }
    }
  }
}

/** Visible only with ≥1 approved image; picks the best approved image as primary if none chosen. */
export async function applyPublishRule(productId: string) {
  const product = await db.product.findUniqueOrThrow({ where: { id: productId }, include: { images: true } });
  const approved = product.images.filter((i) => i.status === "approved" && i.url4x5).sort((a, b) => (b.score ?? 0) - (a.score ?? 0));
  if (approved.length && !approved.some((i) => i.isPrimary)) {
    await db.productImage.updateMany({ where: { productId }, data: { isPrimary: false } });
    await db.productImage.update({ where: { id: approved[0].id }, data: { isPrimary: true } });
  }
  if (product.status === "draft" && approved.length) {
    await db.product.update({ where: { id: productId }, data: { status: "active" } });
  } else if (product.status === "active" && !approved.length) {
    await db.product.update({ where: { id: productId }, data: { status: "draft" } });
  }
}
