import type { MetadataRoute } from "next";
import { siteUrl } from "@/lib/contact";

export default function robots(): MetadataRoute.Robots {
  const prod = process.env.ALLOW_INDEXING === "true"; // explicit opt-in, so a preview with sample data is never indexed
  return {
    rules: prod ? [{ userAgent: "*", allow: "/", disallow: ["/admin", "/api", "/cart", "/checkout", "/order", "/account"] }] : [{ userAgent: "*", disallow: "/" }],
    sitemap: `${siteUrl()}/sitemap.xml`,
  };
}
