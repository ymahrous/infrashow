import type { Params } from './nir';

export interface Preset { id: string; title: string; note: string; params: Params }
const base: Params = { light: 'sun', sensor: 'standard', filter: 'long', nm: 720, width: 50, output: 'mono', ev: 0, lightLevel: 0, contrast: .35, soft: .5, glow: .15, vignette: .3, read: 4, grain: 0, falloff: .8 };

export const PRESETS: Preset[] = [
  { id: 'photo', title: 'Classic infrared', note: 'White leaves, dark sky', params: base },
  { id: 'film', title: 'Dreamy film', note: 'Soft glow and grain', params: { ...base, nm: 700, lightLevel: 1, contrast: .5, soft: .9, glow: .75, vignette: .5, read: 2, grain: 1.2 } },
  { id: 'vision', title: 'Crisp detail', note: 'Like a factory camera', params: { ...base, light: 'led850', sensor: 'enhanced', filter: 'band', nm: 850, contrast: .1, glow: 0, vignette: .2, read: 5, falloff: .35 } },
  { id: 'night', title: 'Night camera', note: 'Like security footage', params: { ...base, light: 'led940', filter: 'band', nm: 940, width: 60, lightLevel: -2.5, contrast: .25, soft: 1.2, glow: .2, vignette: .5, read: 7, falloff: 1 } }
];
export const DEFAULTS = base;
export const samePreset = (a: Params, b: Params) => (Object.keys(b) as (keyof Params)[]).every(k => a[k] === b[k]);

/** Settings read back from the browser: keep only values of the right kind. */
export function restore(raw: string | null): Params {
  try {
    const s = JSON.parse(raw ?? 'null'), out: Record<string, unknown> = { ...base };
    if (!s || typeof s !== 'object') return base;
    const allowed: Record<string, string[]> = { light: ['sun', 'tungsten', 'led850', 'led940'], sensor: ['standard', 'enhanced'], filter: ['long', 'band'], output: ['mono', 'cir'] };
    for (const k of Object.keys(base)) if (allowed[k] ? allowed[k].includes(s[k]) : Number.isFinite(s[k])) out[k] = s[k];
    return out as unknown as Params;
  } catch { return base; }
}
