import { defineRouting } from "next-intl/routing";

export const routing = defineRouting({
  locales: ["en", "ar"],
  defaultLocale: "en",
  localePrefix: "as-needed", // English at "/", Arabic at "/ar"
  localeDetection: false, // international buyers: never auto-switch; explicit toggle only
});

export type Locale = (typeof routing.locales)[number];
export const isRtl = (l: string) => l === "ar";
