import type { MetadataRoute } from "next";
import { siteUrl } from "@/lib/contact";

export default function robots(): MetadataRoute.Robots {
  const prod = process.env.VERCEL_ENV === "production" || process.env.ALLOW_INDEXING === "true";
  return {
    rules: prod ? [{ userAgent: "*", allow: "/", disallow: ["/admin", "/api", "/cart", "/checkout", "/order", "/account"] }] : [{ userAgent: "*", disallow: "/" }],
    sitemap: `${siteUrl()}/sitemap.xml`,
  };
}
