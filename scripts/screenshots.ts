/**
 * Visual QA: screenshots of key pages (desktop + mobile, EN + AR) → .data/shots
 *   BASE_URL=http://localhost:3000 npx tsx scripts/screenshots.ts [path ...]
 */
import { chromium } from "@playwright/test";
import fs from "node:fs";

const BASE = process.env.BASE_URL ?? "http://localhost:3000";
const paths = process.argv.slice(2).length ? process.argv.slice(2) : ["/", "/ar"];
const out = ".data/shots";

(async () => {
  fs.mkdirSync(out, { recursive: true });
  const browser = await chromium.launch();
  for (const vp of [
    { name: "desktop", width: 1440, height: 900, mobile: false },
    { name: "mobile", width: 390, height: 844, mobile: true },
  ]) {
    if (process.env.ONLY && process.env.ONLY !== vp.name) continue;
    const ctx = await browser.newContext({ viewport: { width: vp.width, height: vp.height }, isMobile: vp.mobile, deviceScaleFactor: 1, reducedMotion: "reduce" });
    await ctx.addInitScript(() => localStorage.setItem("monarch.consent", JSON.stringify({ essential: true, analytics: false, marketing: false })));
    const page = await ctx.newPage();
    for (const p of paths) {
      await page.goto(BASE + p, { waitUntil: "networkidle", timeout: 120_000 });
      // scroll through so lazy images and scroll-reveals load
      await page.evaluate(async () => {
        for (let y = 0; y < document.body.scrollHeight; y += 600) {
          window.scrollTo(0, y);
          await new Promise((r) => setTimeout(r, 120));
        }
        window.scrollTo(0, 0);
      });
      await page.waitForTimeout(900);
      const file = `${out}/${vp.name}${(p === "/" ? "_home" : p.replace(/[/?=&]+/g, "_"))}.png`;
      await page.screenshot({ path: file, fullPage: process.env.FULL !== "0" });
      console.log(file);
    }
    await ctx.close();
  }
  await browser.close();
})();
