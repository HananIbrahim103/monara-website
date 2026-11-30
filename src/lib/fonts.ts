/**
 * Typography
 *  Display: Cormorant Garamond — a high-contrast Garamond with tall, elegant capitals that
 *           echo the Monarch wordmark; reads as editorial and luxurious without feeling cold.
 *           (Alternative proposed: Playfair Display — bolder contrast, more "fashion"; see docs/BRAND.md.)
 *  UI/body: Jost — a geometric sans whose wide, even capitals suit spaced labels like
 *           "LUXURY BOUTIQUE" and stay very legible at small sizes.
 *  Arabic:  Amiri (display, classical Naskh) + IBM Plex Sans Arabic (UI/body).
 */
import { Amiri, Cormorant_Garamond, IBM_Plex_Sans_Arabic, Jost } from "next/font/google";

export const cormorant = Cormorant_Garamond({
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  style: ["normal", "italic"],
  variable: "--font-cormorant",
  display: "swap",
});

export const jost = Jost({ subsets: ["latin"], weight: ["300", "400", "500"], variable: "--font-jost", display: "swap" });

export const amiri = Amiri({ subsets: ["arabic"], weight: ["400", "700"], variable: "--font-amiri", display: "swap" });

export const plexArabic = IBM_Plex_Sans_Arabic({ subsets: ["arabic"], weight: ["300", "400", "500"], variable: "--font-plex-ar", display: "swap" });

export const fontVars = `${cormorant.variable} ${jost.variable} ${amiri.variable} ${plexArabic.variable}`;
