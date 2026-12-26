'use client';
import { useEffect, useRef, useState } from 'react';
import type { CSSProperties, KeyboardEvent, PointerEvent } from 'react';
import { MATS } from '@/lib/nir';
import type { Analysis, Matte, Params } from '@/lib/nir';
import type { Pixels } from '@/lib/image';
import { materialAt, renderNir } from '@/lib/pipeline';

export type View = 'cmp' | 'pairs' | 'nir' | 'mat';
interface Props {
  photo: Pixels; analysis: Analysis; matte: Matte; params: Params; view: View; material: number; brush: number;
  /** called before the labels change, so they can be undone */
  onBeforeEdit: () => void; onEdited: () => void;
}
const RGB = MATS.map(m => [1, 3, 5].map(i => parseInt(m.col.slice(i, i + 2), 16)));

function drawLabels(c: HTMLCanvasElement, A: Analysis) {
  if (c.width !== A.w || c.height !== A.h) { c.width = A.w; c.height = A.h; }
  const d = new ImageData(A.w, A.h), n = A.w * A.h;
  for (let i = 0; i < n; i++) {
    const edge = (i % A.w < A.w - 1 && A.seg[i] !== A.seg[i + 1]) || (i + A.w < n && A.seg[i] !== A.seg[i + A.w]);
    const col = RGB[materialAt(A, i)];
    for (let k = 0; k < 3; k++) d.data[i * 4 + k] = edge ? 255 : col[k];
    d.data[i * 4 + 3] = 255;
  }
  c.getContext('2d')!.putImageData(d, 0, 0);
}

export default function Stage(p: Props) {
  const { photo, analysis: A, matte, params, view } = p;
  const out = useRef<HTMLCanvasElement>(null), src = useRef<HTMLCanvasElement>(null), map = useRef<HTMLCanvasElement>(null);
  const [split, setSplit] = useState(50), down = useRef<{ x: number; y: number; moved: boolean } | null>(null);

  useEffect(() => { const c = src.current!; c.width = photo.w; c.height = photo.h; c.getContext('2d')!.drawImage(photo.canvas, 0, 0); }, [photo]);
  useEffect(() => { // one render per screen frame, however fast a slider moves
    const id = requestAnimationFrame(() => { const c = out.current!, im = renderNir(photo, matte, params);
      if (c.width !== im.width || c.height !== im.height) { c.width = im.width; c.height = im.height; } c.getContext('2d')!.putImageData(im, 0, 0); });
    return () => cancelAnimationFrame(id);
  }, [photo, matte, params]);
  useEffect(() => { if (view === 'mat') drawLabels(map.current!, A); }, [A, matte, view]);

  const at = (e: PointerEvent) => { const r = e.currentTarget.getBoundingClientRect(); return { x: (e.clientX - r.left) / r.width, y: (e.clientY - r.top) / r.height }; };
  const slide = (v: number) => setSplit(Math.max(0, Math.min(100, v)));
  const dab = (x: number, y: number) => { const R = p.brush, cx = x * A.w, cy = y * A.h;
    for (let v = Math.max(0, Math.floor(cy - R)); v < Math.min(A.h, cy + R); v++) for (let u = Math.max(0, Math.floor(cx - R)); u < Math.min(A.w, cx + R); u++)
      if ((u - cx) ** 2 + (v - cy) ** 2 < R * R) A.user[v * A.w + u] = p.material; };

  const start = (e: PointerEvent<HTMLDivElement>) => { e.currentTarget.setPointerCapture(e.pointerId); const q = at(e); down.current = { ...q, moved: false }; if (view === 'cmp') slide(q.x * 100); };
  const move = (e: PointerEvent) => { const d = down.current; if (!d) return; const { x, y } = at(e);
    if (view === 'cmp') return slide(x * 100); if (view !== 'mat') return;
    if (!d.moved) { if (Math.hypot(x - d.x, y - d.y) < .012) return; d.moved = true; p.onBeforeEdit(); }
    const n = Math.max(1, Math.ceil(Math.hypot((x - d.x) * A.w, (y - d.y) * A.h) / 3));
    for (let i = 1; i <= n; i++) dab(d.x + (x - d.x) * i / n, d.y + (y - d.y) * i / n);
    d.x = x; d.y = y; drawLabels(map.current!, A); };
  const end = () => { const d = down.current; down.current = null; if (!d || view !== 'mat') return;
    if (!d.moved) { p.onBeforeEdit(); const cl = (v: number, n: number) => Math.min(n - 1, Math.max(0, Math.floor(v * n)));
      const s = A.seg[cl(d.y, A.h) * A.w + cl(d.x, A.w)]; for (let i = 0; i < A.seg.length; i++) if (A.seg[i] === s) A.user[i] = p.material; }
    p.onEdited(); };
  const cancel = () => { const d = down.current; down.current = null; if (d?.moved) p.onEdited(); };
  const key = (e: KeyboardEvent) => { const d = e.key === 'ArrowLeft' ? -2 : e.key === 'ArrowRight' ? 2 : 0; if (d && view === 'cmp') { slide(split + d); e.preventDefault(); } };

  const role = view === 'cmp' ? { role: 'slider', tabIndex: 0, 'aria-label': 'Compare original and near-infrared', 'aria-valuemin': 0, 'aria-valuemax': 100, 'aria-valuenow': Math.round(split) } : { role: 'group', 'aria-label': view === 'mat' ? 'Material map' : view === 'pairs' ? 'Original and infrared side by side' : 'Near-infrared photo' };
  return (
    <div className="fit" style={{ '--ar': photo.w / photo.h } as CSSProperties} data-view={view === 'pairs' ? 'side' : undefined}>
      <div className={`stage ${view}`} style={{ '--x': `${split}%`, } as CSSProperties} {...role}
        onPointerDown={start} onPointerMove={move} onPointerUp={end} onPointerCancel={cancel} onKeyDown={key}>
        <canvas ref={out} /><canvas ref={src} className="src" /><canvas ref={map} className="map" /><div className="handle" /><span className="tag in">Original</span><span className="tag out">Infrared</span>
      </div>
    </div>
  );
}
