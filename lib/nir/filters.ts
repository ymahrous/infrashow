import { clamp, gauss } from './math';

/* ---- small image tools ---- */
export function box(src: Float32Array, w: number, h: number, r: number) {
  const t = new Float32Array(w * h), o = new Float32Array(w * h);
  for (let y = 0; y < h; y++) { let s = 0, n = 0, k = y * w; for (let x = 0; x < Math.min(r, w); x++) { s += src[k + x]; n++; }
    for (let x = 0; x < w; x++) { if (x + r < w) { s += src[k + x + r]; n++; } if (x - r - 1 >= 0) { s -= src[k + x - r - 1]; n--; } t[k + x] = s / n; } }
  const S = new Float64Array(w); let n = 0; for (let y = 0; y < Math.min(r, h); y++) { n++; for (let x = 0; x < w; x++) S[x] += t[y * w + x]; }
  for (let y = 0; y < h; y++) { if (y + r < h) { n++; for (let x = 0; x < w; x++) S[x] += t[(y + r) * w + x]; } if (y - r - 1 >= 0) { n--; for (let x = 0; x < w; x++) S[x] -= t[(y - r - 1) * w + x]; }
    for (let x = 0; x < w; x++) o[y * w + x] = S[x] / n; }
  return o;
}
export function blur(a: Float32Array, w: number, h: number, sig: number): Float32Array { // small sigmas exact, large ones as three boxes
  if (sig < .2) return a;
  if (sig > 2.5) { const r = Math.max(1, Math.round((Math.sqrt(4 * sig * sig + 1) - 1) / 2)); return box(box(box(a, w, h, r), w, h, r), w, h, r); }
  const R = Math.ceil(sig * 2.6), k: number[] = []; let s = 0; for (let i = -R; i <= R; i++) { k.push(gauss(i, 0, sig)); s += k[k.length - 1]; } k.forEach((v, i) => k[i] = v / s);
  const t = new Float32Array(w * h), o = new Float32Array(w * h);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { let v = 0; for (let i = -R; i <= R; i++) v += k[i + R] * a[y * w + clamp(x + i, 0, w - 1)]; t[y * w + x] = v; }
  for (let y = 0; y < h; y++) for (let i = -R; i <= R; i++) { const q = clamp(y + i, 0, h - 1) * w, kk = k[i + R]; for (let x = 0; x < w; x++) o[y * w + x] += kk * t[q + x]; }
  return o;
}
