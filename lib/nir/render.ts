import { N, clamp, toEnc, toLin } from './math';
import { blur, box } from './filters';
import { FAM, MATS, curve, fit } from './materials';
import type { Luts, Matte, Params, System } from './types';

/* one 3-D table per material: photo colour -> signal the NIR camera would read */
export const GN = 17, fitCache: Record<string, number[][]> = {};
export function buildLuts(sys: System, active: number[], p: Params): Luts {
  const led = p.light.startsWith('led'), out: Luts = {};
  const nodes = Array.from({length: GN}, (_, i) => toLin(i / (GN - 1)));
  for (const m of active) { const id = MATS[m].id, T = new Float32Array(GN ** 3);
    let band: number[] = [], fc: number[][] | null = null;
    if (FAM[id]) { band = FAM[id].map(f => f.R.reduce((s, v, i) => s + v * sys.w[i], 0));
      fc = fitCache[id]; if (!fc) { fc = fitCache[id] = []; for (const r of nodes) for (const g of nodes) for (const b of nodes) fc.push(fit(id, r + .003, g + .003, b + .003)); } }
    let n = 0;
    for (const r of nodes) for (const g of nodes) for (const b of nodes) {
      let v; if (fc) { v = band[fc[n][0]] * Math.max(0, fc[n][1]);
        if (id === 'foliage') v = .66 * (v / .55) ** .5;   // light scatters between leaves and fills shadows
        if (id === 'skin') v = .6 * (v / .6) ** .88;        // sub-surface diffusion softens relief
      } else { const c = curve(id, r, g, b); v = 0; for (let i = 0; i < N; i++) v += c[i] * sys.w[i]; }
      if (led && id === 'sky') v *= .015;                   // the lamp never reaches the sky
      T[n++] = v;
    } out[m] = T; }
  return out;
}

/* ---- scene signal, then the camera ---- */
let seed = 1; const rnd = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
export const NT = new Float32Array(65536).map(() => Math.sqrt(-2 * Math.log(rnd() + 1e-9)) * Math.cos(6.28318 * rnd()));

export function reflect(px: Uint8ClampedArray, w: number, h: number, mt: Matte, luts: Luts) { // scene signal in the chosen band
  const n = w * h, ch = [0, 1, 2].map(c => { const a = new Float32Array(n); for (let i = 0; i < n; i++) a[i] = px[i * 4 + c] / 255; return a; });
  const Y = new Float32Array(n); for (let i = 0; i < n; i++) Y[i] = .25 * ch[0][i] + .65 * ch[1][i] + .1 * ch[2][i];
  const br = Math.max(1, Math.round(w / 700)), cb = ch.map(a => box(a, w, h, br)), Yb = box(Y, w, h, br), out = new Float32Array(n);
  const act = Object.keys(mt.maps).map(Number).filter(m => luts[m]), ma = act.map(m => mt.maps[m][0]), mb = act.map(m => mt.maps[m][1]), T = act.map(m => luts[m]), k = act.length, g1 = GN - 1, g2 = GN * GN;
  for (let y = 0; y < h; y++) { const v = clamp((y + .5) * mt.h / h - .5, 0, mt.h - 1.001), y0 = v | 0, fy = v - y0;
    for (let x = 0; x < w; x++) { const i = y * w + x, u = clamp((x + .5) * mt.w / w - .5, 0, mt.w - 1.001), x0 = u | 0, fx = u - x0, q = y0 * mt.w + x0;
      const w00 = (1 - fx) * (1 - fy), w10 = fx * (1 - fy), w01 = (1 - fx) * fy, w11 = fx * fy, L = Y[i], q2 = q + (mt.h > 1 ? mt.w : 0);
      const d = (L + .02) / (Yb[i] + .02), R = clamp(cb[0][i] * d) * g1, G = clamp(cb[1][i] * d) * g1, B = clamp(cb[2][i] * d) * g1; // luma detail kept, colour noise averaged
      const r0 = Math.min(R | 0, g1 - 1), gg = Math.min(G | 0, g1 - 1), b0 = Math.min(B | 0, g1 - 1), fr = R - r0, fg = G - gg, fb = B - b0, o = r0 * g2 + gg * GN + b0;
      let s = 0, sw = 1e-6;
      for (let j = 0; j < k; j++) { const a = ma[j], b = mb[j];
        let p = (a[q] * L + b[q]) * w00 + (a[q + 1] * L + b[q + 1]) * w10 + (a[q2] * L + b[q2]) * w01 + (a[q2 + 1] * L + b[q2 + 1]) * w11;
        if (p < .04) continue; p *= p; const t = T[j];
        const e = ((z: number) => (t[z] * (1 - fb) + t[z + 1] * fb) * (1 - fg) + (t[z + GN] * (1 - fb) + t[z + GN + 1] * fb) * fg);
        s += p * (e(o) * (1 - fr) + e(o + g2) * fr); sw += p; }
      out[i] = s / sw; } }
  return out;
}

/** Electrons that a white pixel collects. More light or a better sensor means more of them, and less visible noise. */
export const wellSize = (sys: System, p: Params) => 10500 * 2 ** p.lightLevel * sys.qe / .35;

export function expose(sig: Float32Array, w: number, h: number, sys: System, p: Params, px: Uint8ClampedArray, target: Uint8ClampedArray) { // optics, exposure, electrons, tone
  const n = w * h, k = w / 1000, cx = w / 2, cy = h / 2, R2 = cx * cx + cy * cy, led = p.light.startsWith('led');
  let a: Float32Array = new Float32Array(sig);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const r = ((x - cx) ** 2 + (y - cy) ** 2) / R2; a[y * w + x] *= (1 - p.vignette * .5 * r) * (led ? .25 + .75 * Math.exp(-r * 1.7 * p.falloff) + .25 * (1 - p.falloff) * r : 1); }
  const soft = Math.hypot(p.soft * k, Math.min(.9, sys.depth / 60)); a = blur(a, w, h, soft);
  const H = new Uint32Array(4096); for (let i = 0; i < n; i++) H[Math.min(4095, a[i] * 2048 | 0)]++; let c = 0, j = 4095; while (j > 1 && (c += H[j]) < n * .008) j--;
  const g = .82 / Math.max(.02, j / 2048) * 2 ** p.ev; for (let i = 0; i < n; i++) a[i] *= g;
  if (p.glow > 0) { const hi = new Float32Array(n); for (let i = 0; i < n; i++) hi[i] = Math.min(a[i], 1.6) ** 2.2; const b1 = blur(hi, w, h, 7 * k + .5), b2 = blur(hi, w, h, 26 * k + 1); for (let i = 0; i < n; i++) a[i] = a[i] * (1 - .25 * p.glow) + p.glow * (.28 * b1[i] + .2 * b2[i]); }
  const well = wellSize(sys, p), rows = new Float32Array(h), cols = new Float32Array(w); seed = 7; // same scene, same noise
  for (let y = 0; y < h; y++) rows[y] = NT[rnd() * 65536 | 0]; for (let x = 0; x < w; x++) cols[x] = NT[rnd() * 65536 | 0];
  let grain: Float32Array | null = null; if (p.grain > 0) { grain = new Float32Array(n); for (let i = 0; i < n; i++) grain[i] = NT[rnd() * 65536 | 0]; grain = blur(grain, w, h, Math.max(.5, .7 * k)); const q = Math.max(.5, .7 * k); for (let i = 0; i < n; i++) grain[i] *= 3.1 * q; }
  const out = target, cir = p.output === 'cir';
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const i = y * w + x; let v = a[i];
    const e = Math.max(0, v) * well; v += (Math.sqrt(e + p.read ** 2) * NT[rnd() * 65536 | 0] + p.read * .16 * (rows[y] + cols[x])) / well; // shot + read + fixed pattern
    v = v < .72 ? v : .72 + .28 * (1 - Math.exp(-(v - .72) / .28)); // highlight shoulder
    let t = toEnc(Math.max(0, v)); t = clamp(t + p.contrast * (t - .45) * t * (1 - t) * 4); if (grain) t = clamp(t + grain[i] * p.grain * .05 * (1.15 - t));
    if (cir) { out[i * 4] = t * 255; out[i * 4 + 1] = px[i * 4]; out[i * 4 + 2] = px[i * 4 + 1]; } else out[i * 4] = out[i * 4 + 1] = out[i * 4 + 2] = t * 255;
    out[i * 4 + 3] = 255; }
  return out;
}
