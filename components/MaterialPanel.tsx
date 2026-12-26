import { MATS } from '@/lib/nir';

interface Props {
  share: number[]; material: number; brush: number; canUndo: boolean;
  onMaterial: (m: number) => void; onBrush: (r: number) => void; onUndo: () => void; onReset: () => void;
}
export default function MaterialPanel(p: Props) {
  return (
    <div className="paint">
      <p>The app guesses what each area is made of. If one looks wrong, choose what it really is, then tap the area or paint over it.</p>
      <div className="chips">
        {MATS.map((m, i) => (
          <button key={m.id} type="button" aria-pressed={i === p.material} onClick={() => p.onMaterial(i)}>
            <i style={{ background: m.col }} />{m.name}{p.share[i] >= .005 && <small>{Math.round(p.share[i] * 100)}%</small>}
          </button>
        ))}
      </div>
      <div className="row">
        <label htmlFor="brush">Brush size</label>
        <input id="brush" type="range" min={2} max={40} value={p.brush} onChange={e => p.onBrush(+e.target.value)} />
        <button type="button" disabled={!p.canUndo} onClick={p.onUndo}>Undo</button>
        <button type="button" onClick={p.onReset}>Undo all</button>
      </div>
    </div>
  );
}
