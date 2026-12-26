'use client';
import { useEffect, useMemo, useState } from 'react';
import { BINS, figures, histogram } from '@/lib/measure';
import type { Histogram } from '@/lib/measure';
import { renderNir } from '@/lib/pipeline';
import type { Params } from '@/lib/nir';
import SpectrumChart from './SpectrumChart';
import type { MaterialColour } from './SpectrumChart';
import type { Scene } from './Workspace';

const share = (v: number) => v > 0 && v < .001 ? 'under 0.1%' : `${(v * 100).toFixed(1)}%`;

/** Expert's live graphs. They follow the settings a moment later, so that sliders stay quick. */
export default function Bench({ scene, params, colours }: { scene: Scene; params: Params; colours: MaterialColour[] }) {
  const [h, setH] = useState<Histogram | null>(null), f = useMemo(() => figures(params), [params]);
  useEffect(() => { const t = setTimeout(() => setH(histogram(renderNir(scene.low, scene.matte, params).data)), 140); return () => clearTimeout(t); }, [scene, params]);
  const top = h ? Math.max(...h.bins.slice(1, -1), 1) : 1, y = (v: number) => (100 - Math.min(1, v / top) * 96).toFixed(1);
  return (
    <section className="bench" aria-label="Graphs and values">
      <div><h2>What the camera sees</h2><p className="help">Each line shows how much light one material in your photo sends back. The shaded area is the light this camera records.</p>
        <SpectrumChart params={params} colours={colours} /></div>
      <div><h2>Brightness spread</h2><p className="help">From black on the left to white on the right. The taller the graph, the more of the picture has that brightness.</p>
        <svg className="spread" viewBox="0 0 256 100" preserveAspectRatio="none" role="img" aria-label="Brightness spread of the infrared picture">
          {[64, 128, 192].map(x => <line key={x} x1={x} x2={x} y1={0} y2={100} stroke="var(--line)" vectorEffect="non-scaling-stroke" />)}
          {h && <path d={`M0 100${h.bins.map((v, i) => `V${y(v)}H${(i + 1) * 256 / BINS}`).join('')}V100Z`} fill="var(--accent)" />}</svg>
        <dl className="figures">
          <div><dt>No detail, black</dt><dd id="f-dark">{h ? share(h.dark) : '…'}</dd></div><div><dt>No detail, white</dt><dd id="f-bright">{h ? share(h.bright) : '…'}</dd></div></dl>
        <p className="help">If much of the picture has no detail, change Brightness.</p></div>
      <div className="wide"><h2>Calculated values</h2><dl className="figures">
        <div><dt>Average wavelength</dt><dd id="f-centre">{f.centre.toFixed(0)} nm</dd><dd className="help">The middle of the light that is recorded.</dd></div>
        <div><dt>Light turned into signal</dt><dd id="f-caught">{(f.caught * 100).toFixed(0)}%</dd><dd className="help">The rest passes through the sensor unused.</dd></div>
        <div><dt>Depth in the sensor</dt><dd id="f-depth">{f.depth.toFixed(0)} µm</dd><dd className="help">Deeper light spreads and softens the picture.</dd></div>
        <div><dt>Signal to noise</dt><dd id="f-clean">{f.clean.toFixed(0)} to 1</dd><dd className="help">For a mid grey. Higher is cleaner.</dd></div></dl></div>
    </section>
  );
}
