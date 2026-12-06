/**
 * Automated product-image curation.
 *
 * Scores a candidate image 0–100 against Monàra's rubric using deterministic image
 * analysis (sharp). An optional vision-model pass (./vision.ts) can refine the verdict
 * for things pixels alone can't judge reliably (hands/people, logos, watermarks).
 *
 * Output status:
 *   approved      — score ≥ APPROVE_AT and no hard flags
 *   rejected      — hard failure (too small, collage/banner shape, confirmed watermark/logo…)
 *   needs_review  — anything uncertain; a human decides in Admin → Image Review
 */
import sharp from "sharp";

export const APPROVE_AT = 72;
export const REJECT_BELOW = 40;

export interface ImageMetrics {
  width: number;
  height: number;
  aspect: number;
  sharpness: number; // Laplacian variance (higher = sharper)
  brightness: number; // 0–255 mean luma
  contrast: number; // luma stdev
  saturation: number; // 0–1 mean
  colourCast: number; // max channel-mean deviation from grey (0–255)
  borderUniformity: number; // 0–1 (1 = perfectly flat border/background)
  borderBrightness: number; // 0–255
  borderSaturation: number; // 0–1
  textBandScore: number; // 0–1 likelihood of an overlay band (captions/price stickers)
  gutterLines: number; // count of full-width/height flat lines (collage gutters)
}

export interface Verdict {
  status: "approved" | "rejected" | "needs_review";
  score: number;
  reasons: string[];
  flags: string[];
  metrics: ImageMetrics;
}

const ANALYSIS_W = 384;

export async function measure(input: Buffer): Promise<ImageMetrics> {
  const meta = await sharp(input).metadata();
  const width = meta.autoOrient?.width ?? meta.width ?? 0;
  const height = meta.autoOrient?.height ?? meta.height ?? 0;

  // Small RGB working copy
  const { data, info } = await sharp(input).rotate().resize({ width: ANALYSIS_W }).removeAlpha().raw().toBuffer({ resolveWithObject: true });
  const W = info.width;
  const H = info.height;
  const px = W * H;

  const luma = new Float32Array(px);
  let sumL = 0,
    sumS = 0,
    sumR = 0,
    sumG = 0,
    sumB = 0;
  for (let i = 0; i < px; i++) {
    const r = data[i * 3],
      g = data[i * 3 + 1],
      b = data[i * 3 + 2];
    const l = 0.2126 * r + 0.7152 * g + 0.0722 * b;
    luma[i] = l;
    sumL += l;
    sumR += r;
    sumG += g;
    sumB += b;
    const mx = Math.max(r, g, b),
      mn = Math.min(r, g, b);
    sumS += mx === 0 ? 0 : (mx - mn) / mx;
  }
  const brightness = sumL / px;
  let varL = 0;
  for (let i = 0; i < px; i++) varL += (luma[i] - brightness) ** 2;
  const contrast = Math.sqrt(varL / px);
  const meanR = sumR / px,
    meanG = sumG / px,
    meanB = sumB / px,
    grey = (meanR + meanG + meanB) / 3;
  const colourCast = Math.max(Math.abs(meanR - grey), Math.abs(meanG - grey), Math.abs(meanB - grey));

  // Laplacian (sharpness + edge map)
  const lap = new Float32Array(px);
  let lapSum = 0,
    lapSq = 0,
    n = 0;
  for (let y = 1; y < H - 1; y++) {
    for (let x = 1; x < W - 1; x++) {
      const i = y * W + x;
      const v = luma[i - W] + luma[i + W] + luma[i - 1] + luma[i + 1] - 4 * luma[i];
      lap[i] = Math.abs(v);
      lapSum += v;
      lapSq += v * v;
      n++;
    }
  }
  const sharpness = lapSq / n - (lapSum / n) ** 2;

  // Border ring (outer 7%) — background cleanliness
  const ring = Math.max(4, Math.round(Math.min(W, H) * 0.07));
  let bSum = 0,
    bSq = 0,
    bSat = 0,
    bN = 0;
  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      if (x >= ring && x < W - ring && y >= ring && y < H - ring) continue;
      const i = y * W + x;
      const l = luma[i];
      bSum += l;
      bSq += l * l;
      const r = data[i * 3],
        g = data[i * 3 + 1],
        b = data[i * 3 + 2];
      const mx = Math.max(r, g, b),
        mn = Math.min(r, g, b);
      bSat += mx === 0 ? 0 : (mx - mn) / mx;
      bN++;
    }
  }
  const borderBrightness = bSum / bN;
  const borderStd = Math.sqrt(Math.max(0, bSq / bN - borderBrightness ** 2));
  const borderUniformity = Math.max(0, 1 - borderStd / 64);
  const borderSaturation = bSat / bN;

  // Overlay/caption band detection: dense strong edges in a horizontal band near the
  // top or bottom, *relative to* the rest of that band's surroundings. Text produces
  // many short, high-contrast edges with light/dark extremes.
  const strong = 40;
  const bandRows = Math.round(H * 0.16);
  const density = (y0: number, y1: number, x0 = 0, x1 = W) => {
    let c = 0,
      t = 0;
    for (let y = Math.max(1, y0); y < Math.min(H - 1, y1); y++)
      for (let x = Math.max(1, x0); x < Math.min(W - 1, x1); x++) {
        t++;
        if (lap[y * W + x] > strong) c++;
      }
    return t ? c / t : 0;
  };
  const centre = density(Math.round(H * 0.3), Math.round(H * 0.7), Math.round(W * 0.25), Math.round(W * 0.75));
  const quads = [
    density(H - bandRows, H, 0, Math.round(W / 2)),
    density(H - bandRows, H, Math.round(W / 2), W),
    density(0, bandRows, 0, Math.round(W / 2)),
    density(0, bandRows, Math.round(W / 2), W),
  ];
  const peak = Math.max(...quads);
  // An overlay corner is "busy" while the centre (the product) usually is busier still.
  // A corner that rivals/exceeds the subject is suspicious.
  const textBandScore = Math.max(0, Math.min(1, (peak - 0.06) / 0.12)) * (peak > centre * 0.8 ? 1 : 0.5);

  // Collage gutters: full-span rows/cols with near-zero variance away from the edges
  let gutterLines = 0;
  const flatRow = (y: number) => {
    let s = 0,
      q = 0;
    for (let x = 0; x < W; x++) {
      const l = luma[y * W + x];
      s += l;
      q += l * l;
    }
    const m = s / W;
    return q / W - m * m < 9;
  };
  const flatCol = (x: number) => {
    let s = 0,
      q = 0;
    for (let y = 0; y < H; y++) {
      const l = luma[y * W + x];
      s += l;
      q += l * l;
    }
    const m = s / H;
    return q / H - m * m < 9;
  };
  for (let y = Math.round(H * 0.2); y < H * 0.8; y++) if (flatRow(y) && !flatRow(y - 3) && !flatRow(y + 3)) gutterLines++;
  for (let x = Math.round(W * 0.2); x < W * 0.8; x++) if (flatCol(x) && !flatCol(x - 3) && !flatCol(x + 3)) gutterLines++;

  return {
    width,
    height,
    aspect: width / Math.max(1, height),
    sharpness: Math.round(sharpness),
    brightness: Math.round(brightness),
    contrast: Math.round(contrast),
    saturation: Math.round((sumS / px) * 100) / 100,
    colourCast: Math.round(colourCast),
    borderUniformity: Math.round(borderUniformity * 100) / 100,
    borderBrightness: Math.round(borderBrightness),
    borderSaturation: Math.round(borderSaturation * 100) / 100,
    textBandScore: Math.round(textBandScore * 100) / 100,
    gutterLines,
  };
}

export interface ScoreOptions {
  /** Prefer light/neutral backgrounds (catalogue-style shots). Monàra's own dark editorial shots set this false. */
  preferLightBackground?: boolean;
  minShortSide?: number;
}

export function score(m: ImageMetrics, opts: ScoreOptions = {}): Verdict {
  const prefLight = opts.preferLightBackground ?? true;
  const minSide = opts.minShortSide ?? 700;
  const reasons: string[] = [];
  const flags: string[] = [];
  let s = 100;

  const short = Math.min(m.width, m.height);
  if (short < 500) {
    flags.push("too_small");
    reasons.push(`Too small (${m.width}×${m.height})`);
  } else if (short < minSide) {
    s -= 18;
    reasons.push(`Low resolution (${m.width}×${m.height})`);
  }

  if (m.aspect > 2.1 || m.aspect < 0.45) {
    flags.push("banner_shape");
    reasons.push(`Banner/strip aspect ratio (${m.aspect.toFixed(2)})`);
  }
  if (m.gutterLines >= 2) {
    s -= 25;
    reasons.push("Possible collage (straight gutters detected)");
  }

  if (m.sharpness < 25) {
    s -= 30;
    reasons.push("Blurry / soft focus");
  } else if (m.sharpness < 60) {
    s -= 12;
    reasons.push("Slightly soft");
  }

  if (m.brightness < 55) {
    s -= prefLight ? 20 : 4;
    reasons.push("Dark exposure");
  } else if (m.brightness > 238) {
    s -= 15;
    reasons.push("Overexposed");
  }
  if (m.contrast < 22) {
    s -= 10;
    reasons.push("Flat / low contrast");
  }
  if (m.saturation > 0.62) {
    s -= 14;
    reasons.push("Heavy saturation / filter");
  }
  if (m.colourCast > 28) {
    s -= 10;
    reasons.push("Strong colour cast");
  }

  if (prefLight) {
    const clean = m.borderUniformity >= 0.78 && m.borderBrightness >= 170 && m.borderSaturation <= 0.22;
    if (clean) reasons.push("Clean, neutral background");
    else {
      const penalty = Math.round((1 - m.borderUniformity) * 30 + (m.borderBrightness < 150 ? 10 : 0) + (m.borderSaturation > 0.3 ? 8 : 0));
      s -= penalty;
      if (penalty >= 10) reasons.push("Busy or non-neutral background");
    }
  }

  if (m.textBandScore >= 0.6) {
    s -= 22;
    flags.push("possible_text_overlay");
    reasons.push("Possible text/price overlay or watermark near an edge");
  } else if (m.textBandScore >= 0.35) {
    s -= 8;
    reasons.push("Edge detail could be text — check");
  }

  s = Math.max(0, Math.min(100, Math.round(s)));
  const hard = flags.includes("too_small") || flags.includes("banner_shape");
  let status: Verdict["status"];
  if (hard || s < REJECT_BELOW) status = "rejected";
  else if (s >= APPROVE_AT && !flags.includes("possible_text_overlay")) status = "approved";
  else status = "needs_review";

  return { status, score: s, reasons, flags, metrics: m };
}

export async function analyze(input: Buffer, opts?: ScoreOptions) {
  return score(await measure(input), opts);
}

/** 64-bit difference hash (hex) for near-duplicate detection. */
export async function dHash(input: Buffer): Promise<string> {
  const { data } = await sharp(input).rotate().greyscale().resize(9, 8, { fit: "fill" }).raw().toBuffer({ resolveWithObject: true });
  let bits = "";
  for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) bits += data[y * 9 + x] > data[y * 9 + x + 1] ? "1" : "0";
  return BigInt("0b" + bits).toString(16).padStart(16, "0");
}

export function hamming(a: string, b: string) {
  let x = BigInt("0x" + a) ^ BigInt("0x" + b);
  let n = 0;
  while (x) {
    n += Number(x & 1n);
    x >>= 1n;
  }
  return n;
}
