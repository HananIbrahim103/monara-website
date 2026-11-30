/**
 * Partner adapters.
 *
 *  woo_rest       — OFFICIAL (preferred): WooCommerce REST API v3 with consumer key/secret issued by the partner.
 *  feed           — OFFICIAL: a CSV/JSON feed URL the partner provides.
 *  woo_store_api  — DEVELOPMENT FALLBACK: the public WooCommerce Store API, read politely
 *                   (robots.txt honoured, throttled, cached, identified UA). Production use requires
 *                   PARTNER_SYNC_ENABLED=true AND written permission recorded in admin.
 */
import { PoliteClient } from "./http";
import type { ListOptions, PartnerAdapter, PartnerCategory, PartnerProduct } from "./types";

const decode = (s: string) =>
  s
    .replace(/&amp;/g, "&")
    .replace(/&#8211;/g, "–")
    .replace(/&#8217;/g, "’")
    .replace(/&#039;/g, "'")
    .replace(/&quot;/g, '"');

const minorToFils = (minor: string | number, minorUnit = 2) => Math.round((Number(minor) / 10 ** minorUnit) * 100);

// ───────────── WooCommerce Store API (public, read-only) ─────────────
interface StoreApiProduct {
  id: number;
  name: string;
  slug: string;
  permalink: string;
  sku: string;
  short_description: string;
  description: string;
  prices: { price: string; regular_price: string; currency_code: string; currency_minor_unit: number };
  images: { src: string; alt: string }[];
  categories: { slug: string; name: string }[];
  is_in_stock: boolean;
  is_purchasable: boolean;
  type: string;
  variations?: { id: number; attributes: { name: string; value: string }[] }[];
}

export class WooStoreApiAdapter implements PartnerAdapter {
  readonly kind = "woo_store_api";
  private http: PoliteClient;
  constructor(private baseUrl: string) {
    this.http = new PoliteClient(baseUrl, { minIntervalMs: Number(process.env.PARTNER_MIN_INTERVAL_MS ?? 1500) });
  }

  async listCategories(): Promise<PartnerCategory[]> {
    const { data } = await this.http.json<{ slug: string; name: string }[]>(`${this.baseUrl}/wp-json/wc/store/v1/products/categories?per_page=100`);
    return data.map((c) => ({ slug: c.slug, name: decode(c.name) }));
  }

  async *listProducts(opts: ListOptions = {}): AsyncGenerator<PartnerProduct> {
    const perPage = 50;
    let page = 1;
    let yielded = 0;
    for (;;) {
      const { data, headers } = await this.http.json<StoreApiProduct[]>(
        `${this.baseUrl}/wp-json/wc/store/v1/products?per_page=${perPage}&page=${page}&orderby=date&order=desc`,
      );
      const totalPages = Number(headers.get("x-wp-totalpages") ?? 1);
      opts.onProgress?.(`page ${page}/${totalPages} (${data.length} items)`);
      for (const p of data) {
        yield this.map(p);
        if (opts.limit && ++yielded >= opts.limit) return;
      }
      if (page >= totalPages || !data.length) return;
      page++;
    }
  }

  private map(p: StoreApiProduct): PartnerProduct {
    const unit = p.prices.currency_minor_unit ?? 2;
    return {
      id: String(p.id),
      slug: p.slug,
      url: p.permalink,
      name: decode(p.name),
      sku: p.sku || undefined,
      shortDescriptionHtml: p.short_description,
      descriptionHtml: p.description,
      priceFils: minorToFils(p.prices.price, unit),
      regularPriceFils: minorToFils(p.prices.regular_price, unit),
      currency: p.prices.currency_code,
      categories: p.categories.map((c) => ({ slug: c.slug, name: decode(c.name) })),
      variants: [], // Store API exposes variation ids only; prices need per-variation calls (official API preferred)
      images: p.images.map((i) => ({ src: i.src, alt: i.alt })),
      inStock: p.is_in_stock && p.is_purchasable,
    };
  }

  fetchImage(url: string) {
    return this.http.buffer(url);
  }
}

// ───────────── WooCommerce REST v3 (official, keys from partner) ─────────────
interface WooRestProduct {
  id: number;
  name: string;
  slug: string;
  permalink: string;
  sku: string;
  short_description: string;
  description: string;
  price: string;
  regular_price: string;
  stock_status: string;
  categories: { slug: string; name: string }[];
  images: { src: string; alt: string }[];
  type: string;
}

export class WooRestAdapter implements PartnerAdapter {
  readonly kind = "woo_rest";
  private http: PoliteClient;
  private auth: string;
  constructor(
    private baseUrl: string,
    key: string,
    secret: string,
  ) {
    this.http = new PoliteClient(baseUrl, { minIntervalMs: 500, respectRobots: false });
    this.auth = "Basic " + Buffer.from(`${key}:${secret}`).toString("base64");
  }
  async listCategories() {
    const { data } = await this.http.json<{ slug: string; name: string }[]>(`${this.baseUrl}/wp-json/wc/v3/products/categories?per_page=100`, {
      headers: { Authorization: this.auth },
    });
    return data.map((c) => ({ slug: c.slug, name: decode(c.name) }));
  }
  async *listProducts(opts: ListOptions = {}) {
    let page = 1,
      n = 0;
    for (;;) {
      const { data, headers } = await this.http.json<WooRestProduct[]>(`${this.baseUrl}/wp-json/wc/v3/products?per_page=50&page=${page}&status=publish`, {
        headers: { Authorization: this.auth },
      });
      for (const p of data) {
        let variants: PartnerProduct["variants"] = [];
        if (p.type === "variable") {
          const { data: vars } = await this.http.json<{ id: number; price: string; stock_status: string; attributes: { name: string; option: string }[] }[]>(
            `${this.baseUrl}/wp-json/wc/v3/products/${p.id}/variations?per_page=50`,
            { headers: { Authorization: this.auth } },
          );
          variants = vars.map((v) => ({
            id: String(v.id),
            name: v.attributes.map((a) => a.option).join(" · "),
            options: Object.fromEntries(v.attributes.map((a) => [a.name.toLowerCase(), a.option])),
            priceFils: Math.round(Number(v.price) * 100),
            inStock: v.stock_status === "instock",
          }));
        }
        yield {
          id: String(p.id),
          slug: p.slug,
          url: p.permalink,
          name: decode(p.name),
          sku: p.sku || undefined,
          shortDescriptionHtml: p.short_description,
          descriptionHtml: p.description,
          priceFils: Math.round(Number(p.price) * 100),
          regularPriceFils: Math.round(Number(p.regular_price || p.price) * 100),
          currency: "AED",
          categories: p.categories.map((c) => ({ slug: c.slug, name: decode(c.name) })),
          variants,
          images: p.images.map((i) => ({ src: i.src, alt: i.alt })),
          inStock: p.stock_status === "instock",
        } satisfies PartnerProduct;
        if (opts.limit && ++n >= opts.limit) return;
      }
      if (page >= Number(headers.get("x-wp-totalpages") ?? 1)) return;
      page++;
    }
  }
  fetchImage(url: string) {
    return this.http.buffer(url);
  }
}

// ───────────── JSON feed (official) ─────────────
export class FeedAdapter implements PartnerAdapter {
  readonly kind = "feed";
  private http: PoliteClient;
  constructor(private feedUrl: string) {
    this.http = new PoliteClient(feedUrl, { minIntervalMs: 300, respectRobots: false });
  }
  async listCategories() {
    const { data } = await this.http.json<{ products: PartnerProduct[] }>(this.feedUrl);
    const map = new Map<string, PartnerCategory>();
    data.products.forEach((p) => p.categories.forEach((c) => map.set(c.slug, c)));
    return [...map.values()];
  }
  async *listProducts(opts: ListOptions = {}) {
    // Expected shape: { products: PartnerProduct[] } (documented in docs/PARTNER_SYNC.md)
    const { data } = await this.http.json<{ products: PartnerProduct[] }>(this.feedUrl);
    let n = 0;
    for (const p of data.products) {
      yield p;
      if (opts.limit && ++n >= opts.limit) return;
    }
  }
  fetchImage(url: string) {
    return this.http.buffer(url);
  }
}

export function createAdapter(source: { adapter: string; baseUrl: string }): PartnerAdapter {
  switch (source.adapter) {
    case "woo_rest":
      if (!process.env.PARTNER_WOO_KEY || !process.env.PARTNER_WOO_SECRET) throw new Error("woo_rest requires PARTNER_WOO_KEY/PARTNER_WOO_SECRET");
      return new WooRestAdapter(source.baseUrl, process.env.PARTNER_WOO_KEY, process.env.PARTNER_WOO_SECRET);
    case "feed":
      return new FeedAdapter(process.env.PARTNER_FEED_URL ?? source.baseUrl);
    default:
      return new WooStoreApiAdapter(source.baseUrl);
  }
}
