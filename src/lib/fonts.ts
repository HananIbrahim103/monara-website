/**
 * Typography
 *  Headings: Bodoni Moda — a free, high-contrast Didone serif chosen as the closest open-licence
 *            match to the requested "Higuen Elegant Serif" (a commercial font). To switch to the
 *            real Higuen later, add its .woff2 to src/fonts and load it with next/font/local
 *            under the same `--font-heading` variable — nothing else needs to change.
 *  UI/body:  Jost — a geometric sans whose wide, even capitals suit spaced labels and stay
 *            very legible at small sizes.
 *  Arabic:   Amiri (display, classical Naskh) + IBM Plex Sans Arabic (UI/body).
 */
import { Amiri, Bodoni_Moda, IBM_Plex_Sans_Arabic, Jost } from "next/font/google";

export const heading = Bodoni_Moda({
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  style: ["normal", "italic"],
  variable: "--font-heading",
  display: "swap",
});

export const jost = Jost({ subsets: ["latin"], weight: ["300", "400", "500"], variable: "--font-jost", display: "swap" });

export const amiri = Amiri({ subsets: ["arabic"], weight: ["400", "700"], variable: "--font-amiri", display: "swap" });

export const plexArabic = IBM_Plex_Sans_Arabic({ subsets: ["arabic"], weight: ["300", "400", "500"], variable: "--font-plex-ar", display: "swap" });

export const fontVars = `${heading.variable} ${jost.variable} ${amiri.variable} ${plexArabic.variable}`;
