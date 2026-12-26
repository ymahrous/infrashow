import { encode, readPixels, toCanvas } from './image';
import { renderNir } from './pipeline';
import type { Matte, Params } from './nir';

export interface ExportOptions { format: 'png' | 'jpeg'; size: 1600 | 2600 | 4000; content: 'nir' | 'pair' }
export const EXPORT_DEFAULTS: ExportOptions = { format: 'png', size: 2600, content: 'nir' };
const MAX_AREA = 16e6; // phones refuse larger canvases

export function restoreExport(raw: string | null): ExportOptions {
  try { const s = JSON.parse(raw ?? 'null'); return { format: s.format === 'jpeg' ? 'jpeg' : 'png', size: [1600, 2600, 4000].includes(s.size) ? s.size : 2600, content: s.content === 'pair' ? 'pair' : 'nir' }; } catch { return EXPORT_DEFAULTS; }
}
export async function exportPhoto(img: HTMLImageElement, matte: Matte, p: Params, o: ExportOptions) {
  const area = img.naturalWidth * img.naturalHeight * (o.content === 'pair' ? 2.05 : 1), long = Math.max(img.naturalWidth, img.naturalHeight);
  const full = readPixels(img, Math.min(o.size, Math.floor(long * Math.sqrt(MAX_AREA / area))));
  let out = toCanvas(renderNir(full, matte, p));
  if (o.content === 'pair') { // portrait photos sit side by side, wide ones are stacked
    const gap = Math.max(2, Math.round(Math.max(full.w, full.h) * .008)), wide = full.w > full.h * 1.2, c = document.createElement('canvas');
    c.width = wide ? full.w : full.w * 2 + gap; c.height = wide ? full.h * 2 + gap : full.h; const x = c.getContext('2d')!; x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height);
    x.drawImage(full.canvas, 0, 0); x.drawImage(out, wide ? 0 : full.w + gap, wide ? full.h + gap : 0); out = c;
  }
  return { blob: await encode(out, o.format), w: out.width, h: out.height };
}
export const exportName = (name: string, p: Params, o: ExportOptions) =>
  `${name.replace(/[^\p{L}\p{N} _-]/gu, '').trim().slice(0, 100) || 'photo'} NIR ${p.nm}nm${o.content === 'pair' ? ' comparison' : ''}.${o.format === 'png' ? 'png' : 'jpg'}`;
