import { M, buildLuts, expose, reflect, system } from './nir';
import type { Analysis, Luts, Matte, Params } from './nir';
import type { Pixels } from './image';

let cache: Luts = {}, cacheKey = '';

/** Photo pixels to finished NIR frame. Lookup tables are reused until the light, filter or sensor changes. */
export function renderNir(src: Pixels, mt: Matte, p: Params): ImageData {
  const sys = system(p), key = [p.light, p.sensor, p.filter, p.nm, p.width].join();
  if (key !== cacheKey) { cache = {}; cacheKey = key; }
  const need = Object.keys(mt.maps).map(Number).filter(m => !cache[m]);
  if (need.length) Object.assign(cache, buildLuts(sys, need, p));
  const signal = reflect(src.px, src.w, src.h, mt, cache), out = new ImageData(src.w, src.h);
  expose(signal, src.w, src.h, sys, p, src.px, out.data);
  return out;
}

/** Most likely material at a pixel of the analysis map; a hand-set label wins. */
export function materialAt(A: Analysis, i: number): number {
  if (A.user[i] !== 255) return A.user[i];
  let m = 0, best = -1;
  for (let k = 0; k < M; k++) if (A.auto[i * M + k] > best) { best = A.auto[i * M + k]; m = k; }
  return m;
}
