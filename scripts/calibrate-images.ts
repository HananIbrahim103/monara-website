import fs from "node:fs";
import path from "node:path";
/** Image-curation calibration: npx tsx scripts/calibrate-images.ts <dir>[::dark] ... */
import { analyze } from "../src/lib/images/analyze";

const dirs = process.argv.slice(2);
(async () => {
  for (const d of dirs) {
    const [dir, light] = d.split("::");
    for (const f of fs.readdirSync(dir).filter((f) => /\.(jpe?g|img|webp|png)$/i.test(f))) {
      try {
        const v = await analyze(fs.readFileSync(path.join(dir, f)), { preferLightBackground: light !== "dark" });
        const m = v.metrics;
        console.log(
          `${f.padEnd(22)} ${v.status.padEnd(13)} ${String(v.score).padStart(3)} | ${m.width}x${m.height} sh=${m.sharpness} br=${m.brightness} bu=${m.borderUniformity} bb=${m.borderBrightness} bs=${m.borderSaturation} sat=${m.saturation} txt=${m.textBandScore} gut=${m.gutterLines} | ${v.reasons.join("; ")}`,
        );
      } catch (e) {
        console.log(f, "ERR", (e as Error).message);
      }
    }
  }
})();
