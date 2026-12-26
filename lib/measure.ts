import { lam, system, wellSize } from './nir';
import type { Params } from './nir';

/* Figures and the brightness spread for Expert. */
export interface Histogram { bins: number[]; dark: number; bright: number }
export const BINS = 64;
/** Counts how many pixels have each brightness. `dark` and `bright` are the shares without any detail left. */
export function histogram(d: Uint8ClampedArray): Histogram {
  const bins = new Array<number>(BINS).fill(0), n = d.length / 4 || 1; let dark = 0, bright = 0;
  for (let i = 0; i < d.length; i += 4) { const v = d[i]; bins[v >> 2]++; if (v < 2) dark++; else if (v > 253) bright++; }
  return { bins, dark: dark / n, bright: bright / n };
}
/** Average wavelength of the recorded light, share of it the sensor turns into signal, how deep it lands in the silicon, and signal to noise at a mid grey. */
export function figures(p: Params) {
  const s = system(p), centre = s.w.reduce((a, v, i) => a + v * lam[i], 0), e = .18 * wellSize(s, p);
  return { centre, caught: s.qe, depth: s.depth, clean: e / Math.sqrt(e + p.read ** 2) };
}
