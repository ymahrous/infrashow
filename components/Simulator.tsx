'use client';
import { useEffect, useMemo, useState } from 'react';
import { IX, LIN, M, matte } from '@/lib/nir';
import type { ExportOptions } from '@/lib/export';
import { materialAt } from '@/lib/pipeline';
import { pictureFile } from '@/lib/image';
import Bench from './Bench';
import Controls from './Controls';
import ExpertControls from './ExpertControls';
import HistoryAsk from './HistoryAsk';
import MaterialPanel from './MaterialPanel';
import SpectrumChart from './SpectrumChart';
import type { MaterialColour } from './SpectrumChart';
import Stage from './Stage';
import type { View } from './Stage';
import TrySample, { SAMPLE } from './TrySample';
import { MAX_PHOTOS, useWorkspace } from './Workspace';
import type { Scene } from './Workspace';

const VIEWS: [View, string][] = [['cmp', 'Compare'], ['pairs', 'Side by side'], ['nir', 'Infrared only'], ['mat', 'Fix areas']];

export default function Simulator() {
  const w = useWorkspace(), { photos, active, params, options, job, mode } = w, expert = mode === 'expert';
  const [scene, setScene] = useState<Scene | null>(null), [view, setView] = useState<View>('cmp'), [material, setMaterial] = useState(IX.foliage), [brush, setBrush] = useState(10);
  const [undos, setUndos] = useState<Uint8Array[]>([]), [drop, setDrop] = useState(false);
  const at = photos.findIndex(x => x.id === active), photo = photos[at], many = photos.length > 1;

  const { scene: getScene, add } = w;
  useEffect(() => { let off = false; setUndos([]); if (!active) { setScene(null); return; } getScene(active).then(s => { if (!off) setScene(s); }).catch(() => {}); return () => { off = true; }; }, [active, getScene]);
  useEffect(() => {
    let depth = 0; const files = (e: DragEvent) => !!e.dataTransfer?.types.includes('Files');
    const enter = (e: DragEvent) => { if (files(e)) { depth++; setDrop(true); } }, over = (e: DragEvent) => { if (files(e)) e.preventDefault(); }, leave = (e: DragEvent) => { if (files(e) && --depth <= 0) { depth = 0; setDrop(false); } };
    const dropped = (e: DragEvent) => { if (!files(e)) return; e.preventDefault(); depth = 0; setDrop(false); add(e.dataTransfer!.files); }, paste = (e: ClipboardEvent) => { if (e.clipboardData?.files.length) add(e.clipboardData.files); };
    addEventListener('dragenter', enter); addEventListener('dragover', over); addEventListener('dragleave', leave); addEventListener('drop', dropped); addEventListener('paste', paste);
    return () => { removeEventListener('dragenter', enter); removeEventListener('dragover', over); removeEventListener('dragleave', leave); removeEventListener('drop', dropped); removeEventListener('paste', paste); };
  }, [add]);

  const shown = scene && scene.id === active ? scene : null;
  const remap = () => { if (!shown) return; const s = { ...shown, matte: matte(shown.analysis) }; setScene(s); w.relabel(s.id, s); };
  const keep = () => { if (shown) { const u = shown.analysis.user.slice(); setUndos(h => [...h.slice(-29), u]); } };
  const undo = () => { const u = undos.at(-1); if (!shown || !u) return; shown.analysis.user.set(u); setUndos(h => h.slice(0, -1)); remap(); };
  const reset = () => { if (!shown) return; keep(); shown.analysis.user.fill(255); remap(); };
  const go = (d: number) => w.setActive(photos[(at + d + photos.length) % photos.length].id);

  const colours = useMemo<MaterialColour[]>(() => { // average colour of each material, for the chart
    if (!shown) return []; const { analysis: A, low } = shown, sum = Array.from({ length: M }, () => [0, 0, 0, 0]); let total = 0;
    for (let i = 0; i < A.user.length; i += 3) { const q = sum[materialAt(A, i)]; for (let c = 0; c < 3; c++) q[c] += LIN[low.px[i * 4 + c]]; q[3]++; total++; }
    return sum.map((q, m): MaterialColour => ({ m, n: q[3], rgb: [q[0] / q[3], q[1] / q[3], q[2] / q[3]] })).filter(o => o.n > total * .012).sort((a, b) => b.n - a.n).slice(0, 6);
  }, [shown]);

  const picker = (id: string, text: string, main = false) => <label className={main ? 'file main' : 'file'}>{text}<input id={id} type="file" accept="image/*" multiple onChange={e => { add(e.target.files ?? []); e.target.value = ''; }} /></label>;
  const option = <K extends keyof ExportOptions>(k: K, label: string, list: [ExportOptions[K], string][]) => (
    <div className="field"><label htmlFor={`x-${k}`}>{label}</label><select id={`x-${k}`} value={String(options[k])} onChange={e => w.setOptions({ ...options, [k]: list.find(([v]) => String(v) === e.target.value)![0] })}>{list.map(([v, t]) => <option key={String(v)} value={String(v)}>{t}</option>)}</select></div>);
  const say = w.status || (photo && !shown ? 'Looking at your photo' : w.pending && many ? `Updating previews, ${w.pending} to go` : photo ? 'Something looks wrong? Choose Fix areas and tell the app what it is.' : '');

  if (!photo) return (
    <div className={drop ? 'drop' : undefined}><div className="wrap hero">
      <div className="copy"><h1>See your photos in near-infrared</h1>
        <p className="lead">Infrared is light just past red that our eyes cannot see. In it, leaves glow white and blue skies turn dark. Open any photo to see how it might look.</p>
        <div className="row">{picker('file', 'Open a photo', true)}<button type="button" onClick={async () => add([await pictureFile(SAMPLE, 'sample scene.jpg')])}>Try the sample</button></div>
        <p className="help">No account and no upload: your photos stay on this device. You can also drop up to {MAX_PHOTOS} photos here, or paste one.</p>
        <div className="say" role="status">{w.status}</div></div>
      <TrySample /></div></div>
  );
  return (
    <div className={drop ? 'drop' : undefined}>
      <div className="wrap title"><h1>{many ? 'Your photos' : 'Your photo'} in near-infrared</h1><div className="row">{picker('file', 'Add photos')}
        {many && <button type="button" disabled={!!job} onClick={() => w.save(photo.id)}>Save this photo</button>}
        <button type="button" className="main" disabled={!!job} onClick={() => many ? w.saveAll() : w.save(photo.id)}>{many ? `Save all ${photos.length} photos` : 'Save photo'}</button></div></div>
      <div className={expert ? 'wrap app expert' : 'wrap app'}>
        <section aria-label="Photo">
          {shown ? <Stage photo={shown.photo} analysis={shown.analysis} matte={shown.matte} params={params} view={view} material={material} brush={brush} onBeforeEdit={keep} onEdited={remap} />
            : <div className="fit" style={{ '--ar': photo.w ? photo.w / photo.h : 1.5 } as React.CSSProperties}><div className="stage wait"><span>Looking at your photo</span></div></div>}
          <div className="under">
            <div className="row views" role="group" aria-label="View">{VIEWS.map(([v, t]) => <button key={v} type="button" aria-pressed={v === view} onClick={() => setView(v)}>{t}</button>)}</div>
            {many && <div className="row step"><button type="button" aria-label="Previous photo" onClick={() => go(-1)}>‹</button><span>{at + 1} of {photos.length}</span><button type="button" aria-label="Next photo" onClick={() => go(1)}>›</button></div>}
          </div>
          <div className="say" role="status">{say}</div>
          {job && job.total > 1 && <div className="job"><progress max={job.total} value={job.done} aria-label="Saving progress" /><span>{job.done} of {job.total}</span><button type="button" onClick={w.cancel}>Cancel</button></div>}
          {shown && view === 'mat' && <MaterialPanel share={[...shown.matte.share]} material={material} brush={brush} canUndo={undos.length > 0} onMaterial={setMaterial} onBrush={setBrush} onUndo={undo} onReset={reset} />}
        </section>
        <div className="panel">
          <div className="seg" role="group" aria-label="Mode">{([['simple', 'Simple'], ['expert', 'Expert']] as const).map(([m, t]) => <button key={m} type="button" aria-pressed={mode === m} onClick={() => w.setMode(m)}>{t}</button>)}</div>
          {expert ? <ExpertControls params={params} onChange={w.setParams} /> : <Controls params={params} onChange={w.setParams} />}
          <details><summary>Saving options</summary><div>
            {option('content', 'What to save', [['nir', 'Infrared picture only'], ['pair', 'Original and infrared together']])}
            {option('format', 'File type', [['png', 'PNG, best quality'], ['jpeg', 'JPEG, smaller file']])}
            {option('size', 'Size', [[1600, 'Medium, up to 1,600 px'], [2600, 'Large, up to 2,600 px'], [4000, 'Very large, up to 4,000 px (slow)']])}
          </div></details>
        </div>
        {expert && shown && <Bench scene={shown} params={params} colours={colours} />}
      </div>
      {shown && <div className="wrap"><HistoryAsk /></div>}
      {many && <section className="wrap all"><div className="head"><div><h2>All your photos</h2><p>The look you pick applies to every photo. Select one to see it large.</p></div><button type="button" disabled={!!job} onClick={w.clear}>Remove all</button></div>
        <ul className="cards">{photos.map((x, i) => <li key={x.id} className={x.id === active ? 'on' : undefined}>
          <button type="button" className="pair" aria-pressed={x.id === active} aria-label={`View ${x.name}, photo ${i + 1}`} onClick={() => { w.setActive(x.id); document.getElementById('content')?.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion:reduce)').matches ? 'auto' : 'smooth' }); }}>
            <span>{x.before && <img src={x.before} alt="" />}<b>Original</b></span><span>{x.after ? <img src={x.after} alt="" /> : <em>Waiting</em>}<b>Infrared</b></span></button>
          <div className="cap"><span title={x.name}>{x.name}</span><button type="button" disabled={!!job} aria-label={`Save ${x.name}`} onClick={() => w.save(x.id)}>Save</button><button type="button" disabled={!!job} aria-label={`Remove ${x.name}`} onClick={() => w.remove(x.id)}>Remove</button></div></li>)}</ul></section>}
      {shown && !expert && <section className="band"><div className="wrap"><details><summary>See the science behind this photo</summary><div className="inner">
        <p>Each line shows how much light one material sends back, averaged over the photo with its shadows. The shaded area is the light this camera can see. For more graphs and exact numbers, switch to Expert.</p>
        <SpectrumChart params={params} colours={colours} /></div></details></div></section>}
    </div>
  );
}
