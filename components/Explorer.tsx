'use client';
/* Runs the real engine on typical colours, so the page shows what the simulator does. */
import { useMemo, useState } from 'react';
import { IX, LIN, MATS, curve, system } from '@/lib/nir';
import type { Light, Params } from '@/lib/nir';
import { DEFAULTS } from '@/lib/presets';
import SpectrumChart from './SpectrumChart';

const TYPICAL: [string, string, number, number, number][] = [['foliage', 'Green leaf', 88, 110, 50], ['sky', 'Blue sky', 100, 150, 220], ['water', 'Lake water', 60, 90, 110], ['fabric', 'Black dyed cotton', 28, 28, 32], ['stone', 'Red brick', 168, 104, 78], ['carbon', 'Asphalt', 60, 60, 62]];
const hex = (v: number) => { const s = Math.round(255 * (v <= .0031308 ? 12.92 * v : 1.055 * Math.min(1, v) ** (1 / 2.4) - .055)); return `rgb(${s},${s},${s})`; };

export default function Explorer() {
  const [nm, setNm] = useState(850), [light, setLight] = useState<Light>('sun'), params: Params = useMemo(() => ({ ...DEFAULTS, filter: 'band', width: 40, nm, light }), [nm, light]);
  const colours = useMemo(() => TYPICAL.map(([id, , r, g, b]) => ({ m: IX[id], n: 1, rgb: [LIN[r], LIN[g], LIN[b]] as [number, number, number] })), []);
  const seen = useMemo(() => { const w = system(params).w; return colours.map(c => curve(MATS[c.m].id, ...c.rgb).reduce((s, v, i) => s + v * w[i], 0)); }, [params, colours]);
  return (
    <div className="explore">
      <div className="knobs"><div className="field big"><label htmlFor="e-nm">Filter centre</label><output htmlFor="e-nm">{nm} nm</output><input id="e-nm" type="range" min={700} max={1000} step={5} value={nm} onChange={e => setNm(+e.target.value)} /></div>
        <div className="field"><label htmlFor="e-light">Light source</label><select id="e-light" value={light} onChange={e => setLight(e.target.value as Light)}><option value="sun">Sunlight</option><option value="tungsten">Tungsten bulb</option></select></div></div>
      <ul className="tiles">{TYPICAL.map(([id, name, r, g, b], i) => <li key={id}><div><i style={{ background: `rgb(${r},${g},${b})` }} /><i style={{ background: hex(seen[i]) }} /></div><strong>{Math.round(seen[i] * 100)}%</strong><span>{name}</span></li>)}</ul>
      <p className="dim">Left half: colour in the photo. Right half: what the camera reads through a 40 nm filter, as a share of a white surface.</p>
      <SpectrumChart params={params} colours={colours} />
    </div>
  );
}
