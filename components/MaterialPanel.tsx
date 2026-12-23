import { MATS } from '@/lib/nir';

interface Props {
  share: number[]; material: number; brush: number; canUndo: boolean;
  onMaterial: (m: number) => void; onBrush: (r: number) => void; onUndo: () => void; onReset: () => void;
}
export default function MaterialPanel(p: Props) {
  return (
    <div className="paint">
      <p>Pick a material, then tap an area to relabel it or drag to paint. Changes apply to this photo only.</p>
      <div className="chips">
        {MATS.map((m, i) => (
          <button key={m.id} type="button" aria-pressed={i === p.material} onClick={() => p.onMaterial(i)}>
            <i style={{ background: m.col }} />{m.name}{p.share[i] >= .005 && <small>{Math.round(p.share[i] * 100)}%</small>}
          </button>
        ))}
      </div>
      <div className="row">
        <label htmlFor="brush">Brush</label>
        <input id="brush" type="range" min={2} max={40} value={p.brush} onChange={e => p.onBrush(+e.target.value)} />
        <button type="button" disabled={!p.canUndo} onClick={p.onUndo}>Undo</button>
        <button type="button" onClick={p.onReset}>Reset to automatic</button>
      </div>
    </div>
  );
}
