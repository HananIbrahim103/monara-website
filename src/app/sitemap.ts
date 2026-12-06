import type { MetadataRoute } from "next";
import { db } from "@/lib/db";
import { siteUrl } from "@/lib/contact";

export const dynamic = "force-dynamic";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const base = siteUrl();
  const [products, cats, cols, occs, policies] = await Promise.all([
    db.product.findMany({ where: { status: "active" }, select: { slug: true, updatedAt: true } }),
    db.category.findMany({ include: { parent: true } }),
    db.collection.findMany({ select: { slug: true } }),
    db.occasion.findMany({ select: { slug: true } }),
    db.policy.findMany({ select: { slug: true, updatedAt: true } }),
  ]);
  const paths: { p: string; lm?: Date; pr?: number }[] = [
    { p: "/", pr: 1 },
    { p: "/corporate", pr: 0.95 },
    { p: "/corporate/quote", pr: 0.8 },
    { p: "/custom-cake", pr: 0.8 },
    { p: "/custom-hamper", pr: 0.8 },
    { p: "/build-a-bouquet", pr: 0.8 },
    { p: "/contact" },
    { p: "/about" },
    { p: "/faq" },
    { p: "/occasions" },
    ...cats.filter((c) => !c.isEnquiry).map((c) => ({ p: c.parent ? `/${c.parent.slug}/${c.slug}` : `/${c.slug}`, pr: c.parent ? 0.6 : 0.9 })),
    ...cols.map((c) => ({ p: `/collections/${c.slug}`, pr: 0.7 })),
    ...occs.map((o) => ({ p: `/occasions/${o.slug}`, pr: 0.6 })),
    ...products.map((p) => ({ p: `/product/${p.slug}`, lm: p.updatedAt, pr: 0.7 })),
    ...policies.map((p) => ({ p: `/policies/${p.slug}`, lm: p.updatedAt, pr: 0.3 })),
  ];
  return paths.map(({ p, lm, pr }) => ({
    url: `${base}${p === "/" ? "" : p}`,
    lastModified: lm ?? new Date(),
    priority: pr ?? 0.5,
    alternates: { languages: { en: `${base}${p === "/" ? "" : p}`, ar: `${base}/ar${p === "/" ? "" : p}` } },
  }));
}
