'use client';
import { useRouter } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';
import { HISTORY_LIMIT, history, useHistory } from '@/lib/history';
import type { Entry } from '@/lib/history';
import { PRESETS, restore, samePreset } from '@/lib/presets';
import { useWorkspace } from './Workspace';

const LIGHTS = { sun: 'sunlight', tungsten: 'tungsten', led850: '850 nm LED', led940: '940 nm LED' };
const size = (n: number) => n < 1e6 ? `${Math.round(n / 1000)} KB` : `${(n / 1e6).toFixed(1)} MB`;
const SPACE = 5e6; // browsers allow a site about five million characters

export default function HistoryView() {
  const { entries, usage, choice, bytes } = useHistory(), w = useWorkspace(), router = useRouter(), [q, setQ] = useState(''), [ready, setReady] = useState(false), ask = useRef<HTMLDialogElement>(null);
  useEffect(() => setReady(true), []);
  const list = entries.filter(e => e.name.toLowerCase().includes(q.trim().toLowerCase())), fav = Object.entries(usage.presets).sort((a, b) => b[1] - a[1])[0];
  const describe = (e: Entry) => { const p = restore(JSON.stringify(e.params)); return `${PRESETS.find(x => samePreset(p, x.params))?.title ?? 'Custom'}, ${p.nm} nm, ${LIGHTS[p.light]}`; };
  const reuse = (e: Entry) => { w.setParams(restore(JSON.stringify(e.params))); router.push('/'); };
  if (!ready) return <p className="wrap dim">Loading history</p>;
  return (
    <>
      <section className="wrap" aria-label="Usage">
        <dl className="stats">
          <div><dt>Photos converted</dt><dd>{usage.converted.toLocaleString()}</dd></div><div><dt>Photos saved</dt><dd>{usage.saved.toLocaleString()}</dd></div>
          <div><dt>Batches downloaded</dt><dd>{usage.zips.toLocaleString()}</dd></div><div><dt>Favourite look</dt><dd className="word">{fav?.[0] ?? 'None yet'}</dd></div>
        </dl>
        <div className="store"><label htmlFor="space">Browser storage used: {size(bytes)} of about {size(SPACE)}</label><meter id="space" min={0} max={SPACE} high={SPACE * .85} value={bytes} />
          {usage.since > 0 && <p className="dim">Counting since {new Date(usage.since).toLocaleDateString(undefined, { dateStyle: 'long' })}.</p>}</div>
      </section>
      <section className="wrap all">
        <div className="head"><div><h2>Recent photos</h2><p>Small previews and settings of your last {HISTORY_LIMIT} photos, kept only in this browser. Full-size photos are not kept.</p></div>
          <div className="row"><label className="check"><input id="keep" type="checkbox" checked={choice === true} onChange={e => history.choose(e.target.checked)} />Keep a history on this device</label>
            <button type="button" disabled={!entries.length && !usage.since} onClick={() => ask.current?.showModal()}>Clear history</button></div></div>
        {entries.length > 6 && <div className="search"><label htmlFor="q">Search by file name</label><input id="q" type="search" value={q} onChange={e => setQ(e.target.value)} /></div>}
        {!entries.length ? <div className="empty short"><h3>No photos yet</h3><p>{choice ? 'Photos you open in the simulator appear here.' : 'History is off. Tick “Keep a history on this device” to start one.'}</p><button type="button" className="main" onClick={() => router.push('/')}>Open the simulator</button></div>
          : !list.length ? <p className="dim">No file names match “{q}”.</p>
          : <ul className="cards">{list.map(e => <li key={e.id}><div className="pair"><span><img src={e.before} alt={`${e.name}, original`} /><b>Original</b></span><span><img src={e.after} alt={`${e.name}, infrared`} /><b>Infrared</b></span></div>
              <div className="cap tall"><span title={e.name}>{e.name}</span><p>{describe(e)}<br />{new Date(e.at).toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' })}, {e.w} × {e.h} px{e.saved ? `, saved ${e.saved === 1 ? 'once' : `${e.saved} times`}` : ''}</p>
                <button type="button" onClick={() => reuse(e)}>Use these settings</button><button type="button" aria-label={`Delete ${e.name} from history`} onClick={() => history.remove(e.id)}>Delete</button></div></li>)}</ul>}
      </section>
      <dialog ref={ask} aria-labelledby="ask-t"><h2 id="ask-t">Clear all history?</h2><p>This deletes every preview and the usage counts from this browser. It cannot be undone.</p>
        <div className="row"><button type="button" autoFocus onClick={() => ask.current?.close()}>Keep history</button><button type="button" className="main" onClick={() => { history.clear(); ask.current?.close(); }}>Clear history</button></div></dialog>
    </>
  );
}
