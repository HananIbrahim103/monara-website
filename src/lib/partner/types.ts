/** Partner catalogue integration — adapter contract. */

export interface PartnerCategory {
  slug: string;
  name: string;
}

export interface PartnerVariant {
  id: string;
  name: string;
  options: Record<string, string>;
  priceFils: number;
  inStock: boolean;
}

export interface PartnerProduct {
  id: string;
  slug: string;
  url: string;
  name: string;
  sku?: string;
  shortDescriptionHtml?: string;
  descriptionHtml?: string;
  priceFils: number;
  regularPriceFils?: number;
  currency: string;
  categories: PartnerCategory[];
  variants: PartnerVariant[];
  images: { src: string; alt?: string }[];
  inStock: boolean;
}

export interface ListOptions {
  /** stop after N products (first-batch seeding); undefined = full catalogue */
  limit?: number;
  onProgress?: (msg: string) => void;
}

export interface PartnerAdapter {
  readonly kind: string;
  listProducts(opts?: ListOptions): AsyncGenerator<PartnerProduct>;
  listCategories(): Promise<PartnerCategory[]>;
  fetchImage(url: string): Promise<Buffer>;
}
