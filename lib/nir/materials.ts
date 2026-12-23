import { clamp, gauss, lam, ss } from './math';
import { LIGHTS, blood, water } from './optics';

/* ---- camera RGB of a spectrum, equal to 1,1,1 for a white tile ---- */
export const G2 = (x: number, m: number, a: number, b: number) => Math.exp(-.5 * ((x - m) / (x < m ? a : b)) ** 2);
export const CMF = lam.map(l => { // Wyman et al. fits to CIE 1931
  const X = 1.056 * G2(l, 599.8, 37.9, 31) + .362 * G2(l, 442, 16, 26.7) - .065 * G2(l, 501.1, 20.4, 26.2);
  const Y = .821 * G2(l, 568.8, 46.9, 40.5) + .286 * G2(l, 530.9, 16.3, 31.1);
  const Z = 1.217 * G2(l, 437, 11.8, 36) + .681 * G2(l, 459, 26, 13.8);
  return [3.2406 * X - 1.5372 * Y - .4986 * Z, -.9689 * X + 1.8758 * Y + .0415 * Z, .0557 * X - .204 * Y + 1.057 * Z];
});
export const CW = [0, 1, 2].map(c => CMF.reduce((s, v, i) => s + v[c] * LIGHTS.sun[i], 0));
export const rgbOf = (R: number[]) => [0, 1, 2].map(c => Math.max(.002, R.reduce((s, r, i) => s + r * CMF[i][c] * LIGHTS.sun[i], 0) / CW[c]));

/* ---- Kubelka-Munk ---- */
export const KS = (R: number) => (1 - R) ** 2 / (2 * R), RKS = (k: number) => 1 + k - Math.sqrt(k * k + 2 * k);

/* ---- families of physically generated spectra; each pixel picks the best colour match ---- */
export const fam: Record<string, () => number[][]> = {
  foliage() { const out: number[][] = [];
    const chl = lam.map(l => .9 * gauss(l, 435, 28) + .75 * gauss(l, 475, 22) + .47 * gauss(l, 560, 60) + .42 * gauss(l, 630, 26) + 1 * gauss(l, 675, 14) + .061 * gauss(l, 700, 12));
    for (const c of [.3, .6, 1, 1.6, 2.5, 4, 6, 9, 14, 20]) for (const br of [0, .15, .5, 1.5]) for (const y of [0, .8])
      out.push(lam.map((l, i) => .021 + .768 * RKS(c * chl[i] + br * Math.exp(-(l - 500) / 75) + y * gauss(l, 450, 35) * 3 + .2 + .12 * water[i])));
    return out; },
  skin() { const out: number[][] = []; // two layers: melanin filter over scattering dermis (Jacques)
    for (const m of [.01, .025, .045, .07, .11, .16, .23, .32, .43]) for (const b of [.002, .006, .012, .025, .05, .09])
      out.push(lam.map((l, i) => { const base = .244 + 85.3 * Math.exp(-(l - 154) / 66.2);
        const epi = m * 6.6e11 * l ** -3.33 + (1 - m) * base, der = b * blood[i] + .65 * water[i] + (1 - b) * base * .5;
        const sc = 46 * (l / 500) ** -1.42;
        return .025 + .95 * Math.exp(-2 * epi * .006) * Math.exp(-7.5 / Math.sqrt(3 * (1 + sc / der))); }));
    return out; },
  sky() { const out: number[][] = []; // Rayleigh + aerosol + cloud
    for (const r of [0, .1, .25, .5, 1, 2, 4, 12]) for (const h of [0, .5, 1]) out.push(lam.map(l => (r * (l / 550) ** -4.08 + h * (l / 550) ** -1.3 + (1 - h) * .6 * (l / 550) ** -.35 + .02) / (r + 1)));
    return out; },
  water() { const out: number[][] = [];
    for (const f of [.03, .1, .3, .8]) for (const d of [30, 120, 400]) for (const g of [0, .5, 1.5])
      out.push(lam.map((l, i) => f * .3 * (1 + (l / 550) ** -3) / 2 + .25 * Math.exp(-2 * d * water[i]) * Math.exp(-g * Math.exp(-(l - 440) / 60))));
    return out; },
  stone() { const out: number[][] = []; // charge-transfer edge of iron oxides, then the slow near-infrared rise of soils
    for (const a of [0, .12, .25, .4, .6, .8]) for (const c of [470, 520, 560, 590]) for (const s of [-.12, 0])
      out.push(lam.map(l => .5 * (1 - a + a / (1 + Math.exp(-(l - c) / 32))) * (1 + s * (l - 550) / 450) * (1 + .9 * a / (a + .25) * Math.max(0, Math.min(l, 1000) - 650) / 300) * (1 - .05 * a * gauss(l, 880, 45))));
    return out; },
  wood() { const out: number[][] = []; // lignin and tannin absorption decays with wavelength
    for (const k of [.1, .3, .7, 1.5, 3, 6, 12]) for (const w of [60, 85, 120]) out.push(lam.map((l, i) => .92 * RKS(.05 + k * Math.exp(-(l - 500) / w) + .06 * water[i])));
    return out; }
};
// `p` makes brown, drying leaves a slightly less likely match than green ones of the same hue
export const FAM: Record<string, {R: number[]; c: number[]; p: number}[]> = {}; for (const k in fam) FAM[k] = fam[k]().map((R, i) => ({R, c: rgbOf(R), p: k === 'foliage' ? .023 * [0, .15, .5, 1.5][(i >> 1) % 4] : 0}));
// how strongly brightness, not only hue, guides the match
const BRIGHT: Record<string, number> = {skin: .006, foliage: .0063};

/* visible K/S from pixel colour, then the colourant's own behaviour past 680 nm */
export const kmTail: Record<string, (l: number, kr: number, km: number, kmin: number) => number> = {
  fabric: (l, kr, km) => { const e = 1 / (1 + Math.exp((l - 725) / 14)); return e * kr + (1 - e) * (.02 * km + .05); },
  paint: (l, kr, km, kmin) => { const e = 1 / (1 + Math.exp((l - 710) / 12)); return e * kr + (1 - e) * (.75 * kmin + .05 * (km - kmin) + .02); },
  mixed: (l, kr, km, kmin) => { const e = 1 / (1 + Math.exp((l - 715) / 14)); return e * kr + (1 - e) * (.5 * kmin + .12 * (km - kmin) + .03); },
  hair: (l, kr, km) => km * (l / 560) ** -3.4 + .03
};
export const MATS: {id: string; name: string; col: string}[] = [
  {id: 'mixed', name: 'Unknown', col: '#9a9a9a'}, {id: 'foliage', name: 'Leaves and grass', col: '#3f9b45'},
  {id: 'skin', name: 'Skin', col: '#e79a76'}, {id: 'hair', name: 'Hair and fur', col: '#7a4a2b'},
  {id: 'fabric', name: 'Dyed fabric', col: '#8d55b8'}, {id: 'paint', name: 'Paint and plastic', col: '#e0457b'},
  {id: 'carbon', name: 'Asphalt, rubber, ink', col: '#33363b'}, {id: 'stone', name: 'Stone, soil, brick', col: '#c9a25f'},
  {id: 'wood', name: 'Wood and dry plants', col: '#a8672c'}, {id: 'sky', name: 'Sky and cloud', col: '#5aa9e6'},
  {id: 'water', name: 'Water', col: '#1f5fae'}, {id: 'metal', name: 'Metal', col: '#c3cbd3'}, {id: 'glass', name: 'Glass', col: '#5cc2b8'}
];
export const M = MATS.length, IX: Record<string, number> = Object.fromEntries(MATS.map((m, i) => [m.id, i]));

export function fit(id: string, r: number, g: number, b: number) { // best chromatic match; brightness left over is shading
  const s = r + g + b + 1e-6; let best = 1e9, bi = 0;
  FAM[id].forEach((f, i) => { const t = f.c[0] + f.c[1] + f.c[2];
    const d = (r / s - f.c[0] / t) ** 2 + (g / s - f.c[1] / t) ** 2 + (b / s - f.c[2] / t) ** 2 + f.p + (BRIGHT[id] ?? 0) * Math.log(s / t) ** 2; if (d < best) { best = d; bi = i; } });
  const f = FAM[id][bi]; return [bi, s / (f.c[0] + f.c[1] + f.c[2])];
}
export function curve(id: string, r: number, g: number, b: number): number[] { // full 400-1050 nm reflectance for one colour
  if (FAM[id]) { const [i, s] = fit(id, r, g, b); return FAM[id][i].R.map(v => v * s); }
  const Y = .2126 * r + .7152 * g + .0722 * b, vis = (l: number) => l < 455 ? b : l < 540 ? b + (g - b) * (l - 455) / 85 : l < 610 ? g + (r - g) * (l - 540) / 70 : r;
  if (id === 'carbon') return lam.map(l => vis(Math.min(l, 640)) * .3 + Y * .7 * (1 + .15 * (l - 550) / 450));
  if (id === 'metal') return lam.map(l => l < 680 ? vis(l) : r * (1 - .06 * gauss(l, 830, 60)) + .04 * Y);
  if (id === 'glass') return lam.map(l => vis(l) * (l < 660 ? 1 : 1 - .35 * ss(660, 900, l)));
  const [kr, kg, kb] = [r, g, b].map(v => KS(clamp(v, .012, .97))), km = (kr + kg + kb) / 3, kmin = Math.min(kr, kg, kb);
  return lam.map(l => l < 680 ? clamp(vis(l), .012, .97) : RKS(kmTail[id](l, kr, km, kmin)));
}
