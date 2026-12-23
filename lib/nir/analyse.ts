import { LIN, clamp, ss, toEnc } from './math';
import { box } from './filters';
import { IX, M } from './materials';
import type { Analysis, Matte, Segment } from './types';

/* ---- analysis at about 480 px: superpixels, then a soft material guess ---- */
export function analyse(px: Uint8ClampedArray, w: number, h: number): Analysis {
  const n = w * h, Y = new Float32Array(n), Y2 = new Float32Array(n), lab = new Float32Array(n * 3);
  const f = (t: number) => t > .008856 ? Math.cbrt(t) : 7.787 * t + 16 / 116;
  for (let i = 0; i < n; i++) { const r = LIN[px[i * 4]], g = LIN[px[i * 4 + 1]], b = LIN[px[i * 4 + 2]];
    const y = .2126 * r + .7152 * g + .0722 * b, e = toEnc(y); Y[i] = e; Y2[i] = e * e;
    const X = f((.4124 * r + .3576 * g + .1805 * b) / .9505), YY = f(y), Z = f((.0193 * r + .1192 * g + .9505 * b) / 1.089);
    lab[i * 3] = 116 * YY - 16; lab[i * 3 + 1] = 500 * (X - YY); lab[i * 3 + 2] = 200 * (YY - Z); }
  // SLIC superpixels
  const S = Math.sqrt(n / 150), C: number[][] = []; for (let y = S / 2; y < h; y += S) for (let x = S / 2; x < w; x += S) { const i = (y | 0) * w + (x | 0); C.push([lab[i * 3], lab[i * 3 + 1], lab[i * 3 + 2], x, y]); }
  const seg = new Int16Array(n); const D = new Float32Array(n), mm = (11 / S) ** 2;
  for (let it = 0; it < 7; it++) { D.fill(1e9);
    C.forEach((c, k) => { for (let y = Math.max(0, c[4] - S | 0); y < Math.min(h, c[4] + S); y++) for (let x = Math.max(0, c[3] - S | 0); x < Math.min(w, c[3] + S); x++) {
      const i = y * w + x, d = (lab[i * 3] - c[0]) ** 2 + (lab[i * 3 + 1] - c[1]) ** 2 + (lab[i * 3 + 2] - c[2]) ** 2 + mm * ((x - c[3]) ** 2 + (y - c[4]) ** 2); if (d < D[i]) { D[i] = d; seg[i] = k; } } });
    const A = C.map(() => [0, 0, 0, 0, 0, 0]); for (let i = 0; i < n; i++) { const a = A[seg[i]]; a[0] += lab[i * 3]; a[1] += lab[i * 3 + 1]; a[2] += lab[i * 3 + 2]; a[3] += i % w; a[4] += i / w | 0; a[5]++; }
    A.forEach((a, k) => { if (a[5]) C[k] = a.slice(0, 5).map(v => v / a[5]); }); }
  // connected pieces; specks join their neighbour
  const lb = new Int16Array(n).fill(-1), q = new Int32Array(n), segs: Segment[] = [];
  for (let i0 = 0; i0 < n; i0++) { if (lb[i0] >= 0) continue; let a = 0, z = 0, near = -1; const id = segs.length; q[z++] = i0; lb[i0] = id;
    while (a < z) { const i = q[a++], x = i % w; for (const j of [x ? i - 1 : -1, x < w - 1 ? i + 1 : -1, i - w, i + w]) { if (j < 0 || j >= n) continue; if (lb[j] < 0 && seg[j] === seg[i0]) { lb[j] = id; q[z++] = j; } else if (lb[j] >= 0 && lb[j] !== id) near = lb[j]; } }
    if (z < S * S / 6 && near >= 0) { for (let k = 0; k < z; k++) lb[q[k]] = near; segs[near].n += z; }
    else { let sx = 0, sy = 0; for (let k = 0; k < z; k++) { sx += q[k] % w; sy += q[k] / w | 0; } sx /= z; sy /= z; let bd = 1e9, bi = i0;
      for (let k = 0; k < z; k++) { const d = (q[k] % w - sx) ** 2 + ((q[k] / w | 0) - sy) ** 2; if (d < bd) { bd = d; bi = q[k]; } } segs.push({x: bi % w, y: bi / w | 0, n: z}); } }
  // features and scores
  const m1 = box(Y, w, h, 3), m2 = box(Y2, w, h, 3), tex = m1.map((v, i) => Math.sqrt(Math.max(0, m2[i] - v * v)));
  const hsv = (i: number) => { const r = px[i * 4] / 255, g = px[i * 4 + 1] / 255, b = px[i * 4 + 2] / 255, mx = Math.max(r, g, b), d = mx - Math.min(r, g, b);
    let H = 0; if (d > 0) H = mx === r ? ((g - b) / d + 6) % 6 : mx === g ? (b - r) / d + 2 : (r - g) / d + 4; return [H * 60, mx ? d / mx : 0, mx]; };
  const skyLike = (i: number) => { const [H, Sx, V] = hsv(i); return tex[i] < .035 && ((H > 185 && H < 255 && Sx > .06 && V > .35) || (Sx < .14 && V > .68)); };
  const sky = new Uint8Array(n); let a = 0, z = 0, sm = [0, 0, 0], sn = 0, low = 0;
  for (let x = 0; x < w; x++) for (let y = 0; y < 3; y++) { const i = y * w + x; if (!sky[i] && skyLike(i)) { sky[i] = 1; q[z++] = i; } }
  while (a < z) { const i = q[a++], x = i % w; sm[0] += lab[i * 3]; sm[1] += lab[i * 3 + 1]; sm[2] += lab[i * 3 + 2]; sn++;
    for (const j of [x ? i - 1 : -1, x < w - 1 ? i + 1 : -1, i - w, i + w]) if (j >= 0 && j < n && !sky[j] && skyLike(j) && Math.abs(Y[j] - Y[i]) < .05) { sky[j] = 1; q[z++] = j; } }
  if (sn < n * .015 || (sm[2] / sn > 1.5 && sm[0] / sn < 93)) sky.fill(0); else { sm = sm.map(v => v / sn); for (let i = 0; i < n * .7; i++) if (!sky[i] && (lab[i * 3] - sm[0]) ** 2 + (lab[i * 3 + 1] - sm[1]) ** 2 + (lab[i * 3 + 2] - sm[2]) ** 2 < 90) sky[i] = 1; low = .4; }
  const sc = new Float32Array(n * M), acc = new Float32Array(segs.length * M), v = new Float32Array(M);
  for (let i = 0; i < n; i++) { const [H, Sx, V] = hsv(i), r = px[i * 4], g = px[i * 4 + 1], b = px[i * 4 + 2], ex = (2 * g - r - b) / (r + g + b + 12), t = tex[i]; v.fill(0);
    v[IX.mixed] = .3;
    v[IX.foliage] = 2 * ss(.02, .11, ex) * ss(48, 64, H) * (1 - ss(150, 172, H)) * (.45 + .55 * ss(.008, .03, t));
    v[IX.skin] = 1.1 * (H < 42 ? 1 - ss(32, 42, H) : ss(345, 356, H)) * ss(.14, .24, Sx) * (1 - ss(.58, .72, Sx)) * ss(.28, .45, V) * (1 - ss(.03, .07, t));
    v[IX.stone] = .75 * (1 - ss(.14, .3, Sx)) * ss(.12, .3, V) + .35 * (H < 55 ? 1 : 0) * ss(.03, .07, t) * (1 - ss(.5, .7, Sx));
    v[IX.paint] = .9 * ss(.5, .75, Sx) * ss(.2, .4, V) * (H > 55 && H < 165 ? .3 : 1);
    if (low && i / n > low) v[IX.water] = 1.1 * (H > 95 && H < 250 ? 1 : 0) * ss(.02, .06, Sx) * (1 - ss(.45, .7, Sx)) * (1 - ss(.02, .045, t)) * ss(.2, .4, V) * (1 - ss(.05, .1, ex));
    if (sky[i]) { v.fill(0); v[IX.sky] = 1; }
    let s = 0; for (let m = 0; m < M; m++) { v[m] **= 2; s += v[m]; } for (let m = 0; m < M; m++) { sc[i * M + m] = v[m] / s; acc[lb[i] * M + m] += v[m] / s; } }
  segs.forEach((s, k) => { let t = 0; for (let m = 0; m < M; m++) t += acc[k * M + m]; for (let m = 0; m < M; m++) acc[k * M + m] /= t || 1;
    if (acc[k * M + IX.foliage] > .3) for (let m = 0; m < M; m++) acc[k * M + m] = m === IX.foliage ? 1 : 0; }); // gaps and twigs inside a canopy belong to it
  for (let i = 0; i < n; i++) if (!sky[i]) for (let m = 0; m < M; m++) sc[i * M + m] = .3 * sc[i * M + m] + .7 * acc[lb[i] * M + m];
  return {w, h, Y, seg: lb, segs, auto: sc, user: new Uint8Array(n).fill(255)};
}

/* guided filter: the material map snaps to edges of the photo */
export function matte(A: Analysis): Matte {
  const {w, h, Y, auto, user} = A, n = w * h, r = 5, eps = 6e-4, mI = box(Y, w, h, r), II = box(Y.map(v => v * v), w, h, r), maps: Matte['maps'] = {}, share = new Float32Array(M);
  for (let m = 0; m < M; m++) { const p = new Float32Array(n); let s = 0; for (let i = 0; i < n; i++) { p[i] = user[i] < 255 ? +(user[i] === m) : auto[i * M + m]; s += p[i]; }
    share[m] = s / n; if (s / n < 4e-4) continue;
    const mp = box(p, w, h, r), Ip = box(p.map((v, i) => v * Y[i]), w, h, r), a = new Float32Array(n), b = new Float32Array(n);
    for (let i = 0; i < n; i++) { a[i] = (Ip[i] - mI[i] * mp[i]) / (II[i] - mI[i] ** 2 + eps); b[i] = mp[i] - a[i] * mI[i]; }
    maps[m] = [box(a, w, h, 3), box(b, w, h, 3)]; }
  return {w, h, maps, share};
}
