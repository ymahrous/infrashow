import { DEFAULTS, PRESETS, samePreset } from '@/lib/presets';
import type { Params } from '@/lib/nir';

type NumKey = 'nm' | 'width' | 'ev' | 'lightLevel' | 'contrast' | 'soft' | 'glow' | 'vignette' | 'grain';
const signed = (v: number, unit: string) => `${v > 0 ? '+' : ''}${v.toFixed(1)} ${unit}`;
const MORE: { k: NumKey; label: string; min: number; max: number; step: number; show?: (v: number) => string }[] = [
  { k: 'ev', label: 'Exposure', min: -2, max: 2, step: .1, show: v => signed(v, 'EV') },
  { k: 'lightLevel', label: 'Light level (less light, more noise)', min: -5, max: 2, step: .1, show: v => signed(v, 'stops') },
  { k: 'contrast', label: 'Contrast', min: 0, max: 1, step: .05 },
  { k: 'soft', label: 'Lens softness', min: 0, max: 3, step: .1 },
  { k: 'glow', label: 'Highlight glow', min: 0, max: 1, step: .05 },
  { k: 'vignette', label: 'Vignette', min: 0, max: 1, step: .05 },
  { k: 'grain', label: 'Film grain', min: 0, max: 2, step: .1 }
];

export default function Controls({ params: p, onChange }: { params: Params; onChange: (p: Params) => void }) {
  const range = (k: NumKey, label: string, min: number, max: number, step: number, text: string, big = false) => (
    <div className={big ? 'field big' : 'field'} key={k}>
      <label htmlFor={k}>{label}</label><output htmlFor={k}>{text}</output>
      <input id={k} type="range" min={min} max={max} step={step} value={p[k]} onChange={e => onChange({ ...p, [k]: +e.target.value })} />
    </div>
  );
  const select = <K extends 'filter' | 'light' | 'sensor' | 'output'>(k: K, label: string, opts: [Params[K], string][], set = (v: Params[K]): Params => ({ ...p, [k]: v })) => (
    <div className="field">
      <label htmlFor={k}>{label}</label>
      <select id={k} value={p[k]} onChange={e => onChange(set(e.target.value as Params[K]))}>{opts.map(([v, t]) => <option key={v} value={v}>{t}</option>)}</select>
    </div>
  );
  // An LED emits one narrow band, so move the filter to where its light is.
  const withLight = (light: Params['light']): Params => ({ ...p, light,
    nm: light === 'led850' ? (p.filter === 'band' ? 850 : Math.min(p.nm, 830)) : light === 'led940' && p.filter === 'band' ? 940 : p.nm });

  return (
    <aside aria-label="Camera">
      <div className="presets">
        {PRESETS.map(x => <button key={x.id} type="button" aria-pressed={samePreset(p, x.params)} onClick={() => onChange({ ...x.params })}>{x.title}<small>{x.note}</small></button>)}
      </div>
      {range('nm', 'Filter wavelength', 700, 1000, 5, `${p.nm} nm`, true)}
      {select('filter', 'Filter type', [['long', 'Long-pass: everything above'], ['band', 'Band-pass: a narrow slice']])}
      {p.filter === 'band' && range('width', 'Band width', 10, 100, 5, `${p.width} nm`)}
      {select('light', 'Light source', [['sun', 'Sunlight'], ['tungsten', 'Tungsten bulb'], ['led850', '850 nm LED on the camera'], ['led940', '940 nm LED on the camera']], withLight)}
      {select('sensor', 'Sensor', [['standard', 'Standard silicon'], ['enhanced', 'NIR-enhanced silicon']])}
      {select('output', 'Output', [['mono', 'Black and white'], ['cir', 'Colour infrared (leaves red)']])}
      <details><summary>Exposure, lens and noise</summary><div>
        {MORE.map(m => range(m.k, m.label, m.min, m.max, m.step, m.show ? m.show(p[m.k]) : p[m.k].toFixed(2)))}
        <button type="button" onClick={() => onChange({ ...DEFAULTS })}>Reset camera settings</button>
      </div></details>
    </aside>
  );
}
