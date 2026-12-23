// Wavelength grid and small numeric helpers
export const L0 = 400, DL = 10, N = 66, lam = Array.from({length: N}, (_, i) => L0 + i * DL);
export const clamp = (x: number, a = 0, b = 1) => x < a ? a : x > b ? b : x;
export const ss = (a: number, b: number, x: number) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
export const knots = (pts: number[][]): number[] => lam.map(l => { let i = 0; while (i < pts.length - 2 && l > pts[i + 1][0]) i++;
  const [a, b] = [pts[i], pts[i + 1]]; return a[1] + (b[1] - a[1]) * clamp((l - a[0]) / (b[0] - a[0])); });
export const gauss = (l: number, c: number, w: number) => Math.exp(-0.5 * ((l - c) / w) ** 2);
export const toLin = (c: number) => c <= .04045 ? c / 12.92 : ((c + .055) / 1.055) ** 2.4;
export const toEnc = (c: number) => c <= .0031308 ? 12.92 * c : 1.055 * c ** (1 / 2.4) - .055;
export const LIN = new Float32Array(256).map((_, i) => toLin(i / 255));
