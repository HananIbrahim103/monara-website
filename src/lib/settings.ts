/**
 * Settings — single source of truth for contact details, hours, business/VAT data and
 * feature flags. Stored in the `Setting` table, editable in Admin → Settings.
 * Defaults below are PLACEHOLDERS and are flagged as such in the admin UI.
 */
import { cache } from "react";
import { db } from "./db";
import type { BusinessHours } from "./hours";
import { DEFAULT_CAKE_PRICING, type CakePricingConfig } from "./pricing";

export interface ContactSettings {
  whatsapp: string; // E.164 without "+", used for wa.me
  whatsappCorporate: string;
  phone: string; // display/tel
  phoneCorporate: string;
  email: string;
  emailCorporate: string;
  address: string;
  addressAr: string;
  serviceArea: string;
  calendlyUrl?: string; // "Book a consultation" (timezone-aware scheduler)
  instagram?: string;
  isPlaceholder: boolean;
}

export interface BusinessSettings {
  legalName: string;
  trn: string;
  address: string;
  vatRate: number; // 0.05 standard UAE rate — configurable
  vatInclusiveDisplay: boolean;
  bankDetails: string;
  isPlaceholder: boolean;
}

export interface FeatureSettings {
  demoMode: boolean; // shows "sample catalogue" notices
  conciergeName: string;
  conciergeEnabled: boolean;
  loyaltyEnabled: boolean;
  enquiryResponseTime: string;
  enquiryResponseTimeAr: string;
}

export interface AllSettings {
  contact: ContactSettings;
  hours: BusinessHours;
  business: BusinessSettings;
  features: FeatureSettings;
  cakePricing: CakePricingConfig;
  delivery: { prepBufferHours: number; horizonDays: number };
}

export const DEFAULT_SETTINGS: AllSettings = {
  contact: {
    whatsapp: "971500000000",
    whatsappCorporate: "971500000000",
    phone: "+971 50 000 0000",
    phoneCorporate: "+971 50 000 0000",
    email: "hello@monarch.example",
    emailCorporate: "corporate@monarch.example",
    address: "Studio address to be confirmed, Dubai, UAE",
    addressAr: "عنوان الاستوديو قيد التأكيد، دبي، الإمارات",
    serviceArea: "Dubai · Abu Dhabi · Sharjah · Ajman",
    calendlyUrl: "",
    instagram: "",
    isPlaceholder: true,
  },
  hours: {
    week: {
      "0": ["09:00", "21:00"],
      "1": ["09:00", "21:00"],
      "2": ["09:00", "21:00"],
      "3": ["09:00", "21:00"],
      "4": ["09:00", "21:00"],
      "5": ["14:00", "21:00"],
      "6": ["09:00", "21:00"],
    },
    replyWithinMinutesOnline: 15,
  },
  business: {
    legalName: "Monarch Luxury Boutique [LEGAL NAME — PLACEHOLDER]",
    trn: "[TRN — PLACEHOLDER]",
    address: "[Registered address — PLACEHOLDER]",
    vatRate: 0.05,
    vatInclusiveDisplay: true,
    bankDetails: "[Bank name, IBAN, SWIFT — PLACEHOLDER]",
    isPlaceholder: true,
  },
  features: {
    demoMode: true,
    conciergeName: "Layla",
    conciergeEnabled: true,
    loyaltyEnabled: false,
    enquiryResponseTime: "within 2 business hours",
    enquiryResponseTimeAr: "خلال ساعتي عمل",
  },
  cakePricing: DEFAULT_CAKE_PRICING,
  delivery: { prepBufferHours: 2, horizonDays: 60 },
};

export const getSettings = cache(async (): Promise<AllSettings> => {
  try {
    const rows = await db.setting.findMany();
    const out = structuredClone(DEFAULT_SETTINGS) as unknown as Record<string, unknown>;
    for (const r of rows) {
      if (r.key in out) out[r.key] = { ...(out[r.key] as object), ...(r.value as object) };
    }
    return out as unknown as AllSettings;
  } catch {
    return DEFAULT_SETTINGS;
  }
});

export async function saveSetting<K extends keyof AllSettings>(key: K, value: AllSettings[K]) {
  await db.setting.upsert({ where: { key }, update: { value: value as never }, create: { key, value: value as never } });
}
