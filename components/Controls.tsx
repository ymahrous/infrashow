import { KNOBS, shown } from '@/lib/knobs';
import type { NumKey } from '@/lib/knobs';
import { DEFAULTS, PRESETS, samePreset } from '@/lib/presets';
import type { Params } from '@/lib/nir';

const PICTURE: [NumKey, boolean][] = [['ev', false], ['contrast', false], ['glow', true], ['soft', false], ['vignette', false], ['grain', false], ['lightLevel', true]]; // true: with an explanation

/** Simple: four looks, and a few plain adjustments for those who want them. */
export default function Controls({ params: p, onChange }: { params: Params; onChange: (p: Params) => void }) {
  const range = ([k, explain]: [NumKey, boolean]) => { const o = KNOBS[k]; return (
    <div className="field" key={k}>
      <label htmlFor={k}>{o.label}</label><output htmlFor={k}>{shown(o, p[k])}{o.unit === '%' ? '' : ' '}{o.unit}</output>
      <input id={k} type="range" min={o.min} max={o.max} step={o.step} value={p[k]} aria-describedby={explain ? `${k}-help` : undefined} onChange={e => onChange({ ...p, [k]: +e.target.value })} />
      {explain && <p className="help" id={`${k}-help`}>{o.help}</p>}
    </div>); };
  return (
    <aside aria-label="Look">
      <div className="block"><h2>Pick a look</h2>
        <div className="presets">
          {PRESETS.map(x => <button key={x.id} type="button" aria-pressed={samePreset(p, x.params)} onClick={() => onChange({ ...x.params })}>{x.title}<small>{x.note}</small></button>)}
        </div>
        {!PRESETS.some(x => samePreset(p, x.params)) && <p className="help own">You are using your own settings. Pick a look to go back to normal.</p>}</div>
      <details><summary>Adjust the picture</summary><div>
        <div className="field"><label htmlFor="output">Colour</label><select id="output" value={p.output} aria-describedby="output-help" onChange={e => onChange({ ...p, output: e.target.value as Params['output'] })}><option value="mono">Black and white</option><option value="cir">Infrared colour</option></select>
          <p className="help" id="output-help">Leaves turn red in the colour version, as in satellite pictures.</p></div>
        {PICTURE.map(range)}
        <button type="button" onClick={() => onChange({ ...DEFAULTS })}>Start again with Classic infrared</button>
      </div></details>
    </aside>
  );
}
