export type Light = 'sun' | 'tungsten' | 'led850' | 'led940';
export type Sensor = 'standard' | 'enhanced';
export interface Params {
  light: Light; sensor: Sensor; filter: 'long' | 'band'; output: 'mono' | 'cir';
  /** filter wavelength and band width, nm */
  nm: number; width: number;
  /** exposure in EV; light level in stops, which sets photon noise */
  ev: number; lightLevel: number;
  contrast: number; soft: number; glow: number; vignette: number; read: number; grain: number; falloff: number;
}
export interface System { w: number[]; F: number[]; Q: number[]; E: number[]; total: number; qe: number; depth: number }
export interface Segment { x: number; y: number; n: number }
export interface Analysis {
  w: number; h: number; Y: Float32Array; seg: Int16Array; segs: Segment[];
  /** automatic score per pixel and material */
  auto: Float32Array;
  /** material set by hand, 255 where untouched */
  user: Uint8Array;
}
export interface Matte { w: number; h: number; maps: Record<number, [Float32Array, Float32Array]>; share: Float32Array }
export type Luts = Record<number, Float32Array>;
