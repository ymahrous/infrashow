import { DEFAULTS, PRESETS, samePreset } from '@/lib/presets';
import type { Params } from '@/lib/nir';

type NumKey = 'nm' | 'width' | 'ev' | 'lightLevel' | 'contrast' | 'soft' | 'glow' | 'vignette' | 'grain';
const signed = (v: number, unit: string) => `${v > 0 ? '+' : ''}${v.toFixed(1)} ${unit}`, percent = (max: number) => (v: number) => `${Math.round(v / max * 100)}%`;
interface Knob { k: NumKey; label: string; help?: string; min: number; max: number; step: number; show: (v: number) => string }
const PICTURE: Knob[] = [
  { k: 'ev', label: 'Brightness', min: -2, max: 2, step: .1, show: v => signed(v, 'EV') },
  { k: 'contrast', label: 'Contrast', min: 0, max: 1, step: .05, show: percent(1) },
  { k: 'glow', label: 'Glow', help: 'Bright areas spill softly into their surroundings.', min: 0, max: 1, step: .05, show: percent(1) },
  { k: 'soft', label: 'Softness', min: 0, max: 3, step: .1, show: percent(3) },
  { k: 'vignette', label: 'Dark corners', min: 0, max: 1, step: .05, show: percent(1) },
  { k: 'grain', label: 'Film grain', min: 0, max: 2, step: .1, show: percent(2) },
  { k: 'lightLevel', label: 'Amount of light', help: 'Less light makes the picture grainier, as in a real camera.', min: -5, max: 2, step: .1, show: v => signed(v, 'stops') }
];

export default function Controls({ params: p, onChange }: { params: Params; onChange: (p: Params) => void }) {
  const range = ({ k, label, help, min, max, step, show }: Knob, big = false) => (
    <div className={big ? 'field big' : 'field'} key={k}>
      <label htmlFor={k}>{label}</label><output htmlFor={k}>{show(p[k])}</output>
      <input id={k} type="range" min={min} max={max} step={step} value={p[k]} aria-describedby={help && `${k}-help`} onChange={e => onChange({ ...p, [k]: +e.target.value })} />
      {help && <p className="help" id={`${k}-help`}>{help}</p>}
    </div>
  );
  const select = <K extends 'filter' | 'light' | 'sensor' | 'output'>(k: K, label: string, help: string, opts: [Params[K], string][], set = (v: Params[K]): Params => ({ ...p, [k]: v })) => (
    <div className="field">
      <label htmlFor={k}>{label}</label>
      <select id={k} value={p[k]} aria-describedby={`${k}-help`} onChange={e => onChange(set(e.target.value as Params[K]))}>{opts.map(([v, t]) => <option key={v} value={v}>{t}</option>)}</select>
      <p className="help" id={`${k}-help`}>{help}</p>
    </div>
  );
  // An LED emits one narrow band, so move the filter to where its light is.
  const withLight = (light: Params['light']): Params => ({ ...p, light,
    nm: light === 'led850' ? (p.filter === 'band' ? 850 : Math.min(p.nm, 830)) : light === 'led940' && p.filter === 'band' ? 940 : p.nm });

  return (
    <aside aria-label="Look">
      <div className="block"><h2>Pick a look</h2>
        <div className="presets">
          {PRESETS.map(x => <button key={x.id} type="button" aria-pressed={samePreset(p, x.params)} onClick={() => onChange({ ...x.params })}>{x.title}<small>{x.note}</small></button>)}
        </div></div>
      <details><summary>Adjust the picture</summary><div>
        {select('output', 'Colour', 'Leaves turn red in the colour version, as in satellite pictures.', [['mono', 'Black and white'], ['cir', 'Infrared colour']])}
        {PICTURE.map(m => range(m))}
        <button type="button" onClick={() => onChange({ ...DEFAULTS })}>Start again with Classic infrared</button>
      </div></details>
      <details><summary>Camera settings for experts</summary><div>
        {range({ k: 'nm', label: 'Filter wavelength', help: 'Higher numbers go deeper into infrared: darker water, more grain.', min: 700, max: 1000, step: 5, show: v => `${v} nm` }, true)}
        {select('filter', 'Filter type', 'Which light the filter lets through.', [['long', 'Everything above that wavelength'], ['band', 'Only a narrow slice around it']])}
        {p.filter === 'band' && range({ k: 'width', label: 'Slice width', min: 10, max: 100, step: 5, show: v => `${v} nm` })}
        {select('light', 'Light source', 'A lamp on the camera cannot light the sky, so it turns black.', [['sun', 'Sunlight'], ['tungsten', 'Tungsten bulb'], ['led850', 'Infrared lamp, 850 nm'], ['led940', 'Infrared lamp, 940 nm']], withLight)}
        {select('sensor', 'Sensor', 'An enhanced sensor catches more infrared, so there is less grain.', [['standard', 'Standard'], ['enhanced', 'Enhanced for infrared']])}
      </div></details>
    </aside>
  );
}
