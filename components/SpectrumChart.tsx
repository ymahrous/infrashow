'use client';
import { useEffect, useMemo, useRef, useState } from 'react';
import { IX, MATS, curve, lam, system } from '@/lib/nir';
import type { Params } from '@/lib/nir';

/** Average linear colour of one material in the photo, and how many pixels it covers. */
export interface MaterialColour { m: number; n: number; rgb: [number, number, number] }
const POINTS = lam.slice(0, 61);
const STOPS: [number, string][] = [[0, '#5b2fc4'], [.2, '#2d63ee'], [.38, '#22b573'], [.56, '#e8d13a'], [.72, '#ea6a2a'], [1, '#8f1022']];

export default function SpectrumChart({ params, colours }: { params: Params; colours: MaterialColour[] }) {
  const ref = useRef<SVGSVGElement>(null), [{ W, k }, setSize] = useState({ W: 900, k: 1 });
  useEffect(() => { const ro = new ResizeObserver(() => ref.current && setSize({ W: ref.current.clientWidth || 900, k: parseFloat(getComputedStyle(document.documentElement).fontSize) / 16 || 1 })); ro.observe(ref.current!); return () => ro.disconnect(); }, []);
  // k is the reader's text size, so labels never outgrow the space kept for them
  const small = W < 560 * k, bare = W < 210 * k, right = (bare ? 8 : small ? 92 : 172) * k, // bare: no room beside the graph, so the names go below it
    H = 320 * k, LEFT = 38 * k, BOTTOM = 48 * k, TOP = 10 * k, gap = 19 * k, tight = W - LEFT - right < 210 * k;
  const X = (l: number) => LEFT + (l - 400) / 600 * (W - LEFT - right), Y = (v: number) => TOP + (1 - Math.min(1, v)) * (H - TOP - BOTTOM);
  const path = (c: number[]) => POINTS.map((l, i) => `${i ? 'L' : 'M'}${X(l).toFixed(1)} ${Y(c[i]).toFixed(1)}`).join('');
  const { light, sensor, filter, nm, width } = params;
  const response = useMemo(() => { const w = system(params).w, top = Math.max(...w) || 1; return w.map(v => v / top); }, [light, sensor, filter, nm, width]);
  const lines = useMemo(() => colours.map(o => ({ m: o.m, c: curve(MATS[o.m].id, ...o.rgb) })), [colours]);

  // labels sit at the line ends, pushed apart where they would touch
  const labels = lines.map(o => ({ m: o.m, y: Y(o.c[60]) })).sort((a, b) => a.y - b.y);
  labels.forEach((o, i) => { if (i) o.y = Math.max(o.y, labels[i - 1].y + gap); });
  for (let i = labels.length - 1, max = H - BOTTOM; i >= 0; i--, max -= gap) labels[i].y = Math.min(labels[i].y, max);

  const name = (m: number) => small ? MATS[m].name.split(/ and |,/)[0] : MATS[m].name;
  return (<>
    <svg ref={ref} className="chart" role="img" aria-label="Reflectance by wavelength for the materials in the photo, with the camera response">
      <defs><linearGradient id="visible">{STOPS.map(([o, c]) => <stop key={o} offset={o} stopColor={c} />)}</linearGradient></defs>
      {[0, .25, .5, .75, 1].map(v => <g key={v}><line x1={LEFT} x2={W - right} y1={Y(v)} y2={Y(v)} stroke="var(--line)" />
        {(v * 2) % 1 === 0 && <text className="ax" x={LEFT - 6 * k} y={Y(v) + 5 * k} textAnchor="end">{v === 1 ? '100' : `${v * 100}%`}</text>}</g>)}
      <path d={`${path(response)}L${X(1000)} ${Y(0)}L${X(400)} ${Y(0)}Z`} fill="var(--accent)" opacity={.22} />
      <rect x={X(400)} y={H - BOTTOM + 3 * k} width={X(700) - X(400)} height={7 * k} fill="url(#visible)" />
      {(tight ? [400, 700, 1000] : [400, 550, 700, 850, 1000]).map(l => <text key={l} className="ax" x={X(l)} y={H - BOTTOM + 27 * k} textAnchor="middle">{l}</text>)}
      {tight ? <text className="ax" x={X(700)} y={H - 4 * k} textAnchor="middle">wavelength, nm</text>
        : <><text className="ax" x={X(550)} y={H - 4 * k} textAnchor="middle">visible</text><text className="ax" x={X(850)} y={H - 4 * k} textAnchor="middle">near-infrared, nm</text></>}
      {lines.map(o => <g key={o.m} fill="none"><path d={path(o.c)} stroke="var(--bg)" strokeWidth={6} />
        <path d={path(o.c)} stroke={o.m === IX.carbon ? 'var(--ink)' : MATS[o.m].col} strokeWidth={3} /></g>)}
      {!bare && labels.map(o => <g key={o.m}><rect x={W - right + 6 * k} y={o.y - 5 * k} width={10 * k} height={10 * k} rx={2} fill={MATS[o.m].col} />
        <text x={W - right + 21 * k} y={o.y + 5 * k}>{name(o.m)}</text></g>)}
    </svg>
    {bare && <ul className="names">{labels.map(o => <li key={o.m}><i style={{ background: MATS[o.m].col }} />{name(o.m)}</li>)}</ul>}
  </>);
}
