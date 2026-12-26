'use client';
import { useRef, useState } from 'react';
import type { KeyboardEvent } from 'react';
import { KNOBS, shown, typed, withLight } from '@/lib/knobs';
import type { NumKey } from '@/lib/knobs';
import { DEFAULTS, PRESETS, samePreset } from '@/lib/presets';
import type { Params } from '@/lib/nir';

const TABS = ['Light', 'Filter', 'Camera', 'Picture'] as const;
const COMMON = [720, 760, 850, 940];

/** One setting as a slider and an exact number. Typing takes effect with Enter or on leaving the box. */
function Dial({ k, p, onChange }: { k: NumKey; p: Params; onChange: (p: Params) => void }) {
  const o = KNOBS[k], [draft, setDraft] = useState<string | null>(null);
  const commit = () => { if (draft === null) return; const v = typed(o, draft); setDraft(null); if (v !== null && v !== p[k]) onChange({ ...p, [k]: v }); };
  const nudge = (e: KeyboardEvent) => { if (e.key === 'Enter') return commit(); if (e.key === 'Escape') return setDraft(null); const d = e.key === 'ArrowUp' ? 1 : e.key === 'ArrowDown' ? -1 : 0; if (!d) return;
    e.preventDefault(); setDraft(null); const from = draft === null ? p[k] : typed(o, draft) ?? p[k]; onChange({ ...p, [k]: +Math.min(o.max, Math.max(o.min, from + d * o.step * (e.shiftKey ? 5 : 1))).toFixed(4) }); };
  return (
    <div className="dial"><label htmlFor={k}>{o.label}</label>
      <span className="num"><input id={`${k}-n`} type="text" inputMode={o.min < 0 ? 'text' : 'decimal'} autoComplete="off" aria-label={`${o.label}, exact value`} aria-describedby={`${k}-help`} value={draft ?? shown(o, p[k])} onFocus={e => e.currentTarget.select()} onChange={e => setDraft(e.target.value)} onBlur={commit} onKeyDown={nudge} /><span>{o.unit}</span></span>
      <input id={k} type="range" min={o.min} max={o.max} step={o.step} value={p[k]} aria-valuetext={`${shown(o, p[k])} ${o.unit}`} aria-describedby={`${k}-help`} onChange={e => onChange({ ...p, [k]: +e.target.value })} />
      <p className="help" id={`${k}-help`}>{o.help}</p></div>
  );
}

export default function ExpertControls({ params: p, onChange }: { params: Params; onChange: (p: Params) => void }) {
  const [tab, setTab] = useState(0), tabs = useRef<HTMLDivElement>(null), preset = PRESETS.find(x => samePreset(p, x.params));
  const dial = (k: NumKey) => <Dial key={k} k={k} p={p} onChange={onChange} />;
  const choose = <K extends 'filter' | 'light' | 'sensor' | 'output'>(k: K, label: string, help: string, opts: [Params[K], string][], set = (v: Params[K]): Params => ({ ...p, [k]: v })) => (
    <div className="field"><label htmlFor={k}>{label}</label><select id={k} value={p[k]} aria-describedby={`${k}-help`} onChange={e => onChange(set(e.target.value as Params[K]))}>{opts.map(([v, t]) => <option key={v} value={v}>{t}</option>)}</select><p className="help" id={`${k}-help`}>{help}</p></div>);
  const keys = (e: KeyboardEvent) => { const n = TABS.length, to = e.key === 'ArrowRight' ? (tab + 1) % n : e.key === 'ArrowLeft' ? (tab + n - 1) % n : e.key === 'Home' ? 0 : e.key === 'End' ? n - 1 : -1; if (to < 0) return; e.preventDefault(); setTab(to); (tabs.current!.children[to] as HTMLElement).focus(); };
  const lamp = p.light.startsWith('led');
  return (
    <div className="block" role="group" aria-label="Expert settings">
      <div className="field"><label htmlFor="start">Start from</label><select id="start" value={preset?.id ?? ''} onChange={e => { const x = PRESETS.find(q => q.id === e.target.value); if (x) onChange({ ...x.params }); }}>{!preset && <option value="">My own settings</option>}{PRESETS.map(x => <option key={x.id} value={x.id}>{x.title}</option>)}</select></div>
      <div className="tabs" role="tablist" aria-label="Settings" ref={tabs} onKeyDown={keys}>{TABS.map((t, i) => <button key={t} type="button" role="tab" id={`tab-${t}`} aria-selected={i === tab} aria-controls="tab-panel" tabIndex={i === tab ? 0 : -1} onClick={() => setTab(i)}>{t}</button>)}</div>
      <div className="dials" role="tabpanel" id="tab-panel" aria-labelledby={`tab-${TABS[tab]}`}>
        {tab === 0 && <>{choose('light', 'Light source', 'A lamp on the camera cannot light the sky, so it turns black.', [['sun', 'Sunlight'], ['tungsten', 'Tungsten bulb'], ['led850', 'Infrared lamp, 850 nm'], ['led940', 'Infrared lamp, 940 nm']], v => withLight(p, v))}{dial('lightLevel')}{lamp && dial('falloff')}</>}
        {tab === 1 && <>{choose('filter', 'Filter type', 'Which light the filter lets through.', [['long', 'Everything above a wavelength'], ['band', 'A narrow slice around it']], v => withLight({ ...p, filter: v }, p.light))}{dial('nm')}
          <div className="chips" role="group" aria-label="Common filters">{COMMON.map(v => <button key={v} type="button" aria-pressed={p.nm === v} onClick={() => onChange({ ...p, nm: v })}>{v} nm</button>)}</div>{p.filter === 'band' && dial('width')}</>}
        {tab === 2 && <>{choose('sensor', 'Sensor', 'An enhanced sensor catches more infrared, so there is less grain.', [['standard', 'Standard'], ['enhanced', 'Enhanced for infrared']])}{dial('read')}{dial('soft')}{dial('glow')}{dial('vignette')}</>}
        {tab === 3 && <>{choose('output', 'Colour', 'Leaves turn red in the colour version, as in satellite pictures.', [['mono', 'Black and white'], ['cir', 'Infrared colour']])}{dial('ev')}{dial('contrast')}{dial('grain')}</>}
      </div>
      <button type="button" disabled={samePreset(p, DEFAULTS)} onClick={() => onChange({ ...DEFAULTS })}>Reset everything</button>
    </div>
  );
}
