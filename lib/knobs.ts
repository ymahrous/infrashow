import { RANGE } from './presets';
import type { Params } from './nir';

/* Every number that can be adjusted, described once for Simple and Expert. */
export type NumKey = { [K in keyof Params]: Params[K] extends number ? K : never }[keyof Params];
export interface Knob { k: NumKey; label: string; help: string; min: number; max: number; step: number; unit: string; /** shown number = value times this */ scale: number; digits: number; signed?: boolean }
const knob = (k: NumKey, label: string, help: string, step: number, unit: string, o: { scale?: number; digits?: number; signed?: boolean } = {}): Knob => ({ k, label, help, min: RANGE[k][0], max: RANGE[k][1], step, unit, scale: o.scale ?? 1, digits: o.digits ?? 0, signed: o.signed });
const percent = (k: NumKey, label: string, help: string, step = .05) => knob(k, label, help, step, '%', { scale: 100 / RANGE[k][1] });

export const KNOBS: Record<NumKey, Knob> = {
  nm: knob('nm', 'Wavelength', 'Where the filter opens. Higher numbers go deeper into infrared: darker water, more grain.', 5, 'nm'),
  width: knob('width', 'Slice width', 'How much light around that wavelength gets through. Narrow slices show one effect cleanly.', 5, 'nm'),
  lightLevel: knob('lightLevel', 'Amount of light', 'Each step down halves the light. Less light makes the picture grainier, as in a real camera.', .1, 'stops', { digits: 1, signed: true }),
  falloff: percent('falloff', 'Lamp spread', 'How quickly the lamp fades towards the edges.'),
  read: knob('read', 'Sensor noise', 'Electrons of noise added by the sensor itself. It shows most in the dark.', .5, 'e⁻', { digits: 1 }),
  soft: percent('soft', 'Softness', 'Blur from the lens. Many lenses are less sharp in infrared.', .1),
  glow: percent('glow', 'Glow', 'Bright areas spill softly into their surroundings.'),
  vignette: percent('vignette', 'Dark corners', 'How much darker the lens is at its edges.'),
  ev: knob('ev', 'Brightness', 'One step up is twice as bright.', .1, 'EV', { digits: 1, signed: true }),
  contrast: percent('contrast', 'Contrast', 'Pulls light and dark areas further apart.'),
  grain: percent('grain', 'Film grain', 'Soft speckles, as in photographic film.', .1)
};
/** The number people see, without its unit. */
export const shown = (o: Knob, v: number) => `${o.signed && v > 0 ? '+' : ''}${(v * o.scale).toFixed(o.digits)}`;
/** What someone typed, as a setting: any decimal sign, never outside the limits. Null if it is not a number. */
export function typed(o: Knob, text: string): number | null {
  const t = text.trim().replace(',', '.').replace('−', '-'), n = t ? Number(t) : NaN; if (!Number.isFinite(n)) return null;
  return +Math.min(o.max, Math.max(o.min, n / o.scale)).toFixed(4);
}
/** An LED emits one narrow band, so the filter moves to where its light is. */
export const withLight = (p: Params, light: Params['light']): Params => ({ ...p, light, nm: light === 'led850' ? (p.filter === 'band' ? 850 : Math.min(p.nm, 830)) : light === 'led940' && p.filter === 'band' ? 940 : p.nm });
