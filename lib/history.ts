import { useSyncExternalStore } from 'react';
import { PRESETS, samePreset } from './presets';
import type { Params } from './nir';

export interface Entry { id: string; name: string; at: number; w: number; h: number; before: string; after: string; params: Params; saved: number }
export interface Usage { since: number; converted: number; saved: number; zips: number; presets: Record<string, number> }
const HISTORY = 'nir-history', USAGE = 'nir-usage', OFF = 'nir-history-off', LIMIT = 60;
export const HISTORY_LIMIT = LIMIT;

/* one cached copy, shared by every component and kept in step with other tabs */
interface Snap { entries: Entry[]; usage: Usage; enabled: boolean; bytes: number }
const EMPTY: Snap = { entries: [], usage: { since: 0, converted: 0, saved: 0, zips: 0, presets: {} }, enabled: true, bytes: 0 };
let snap: Snap | null = null; const listeners = new Set<() => void>();
const get = (k: string) => { try { return localStorage.getItem(k); } catch { return null; } };
const parse = <T,>(k: string, fallback: T): T => { try { return JSON.parse(get(k) ?? 'null') ?? fallback; } catch { return fallback; } };
const isEntry = (e: Entry) => !!e && typeof e.id === 'string' && typeof e.name === 'string' && typeof e.at === 'number' && !!e.params && [e.before, e.after].every(s => typeof s === 'string' && s.startsWith('data:image/'));

function load(): Snap {
  const raw = parse<Entry[]>(HISTORY, []), u = parse<Partial<Usage>>(USAGE, {}), num = (v: unknown) => typeof v === 'number' && Number.isFinite(v) ? v : 0;
  let bytes = 0; try { for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i)!; if (k.startsWith('nir-')) bytes += k.length + (get(k)?.length ?? 0); } } catch {}
  return { entries: Array.isArray(raw) ? raw.filter(isEntry) : [], usage: { since: num(u.since), converted: num(u.converted), saved: num(u.saved), zips: num(u.zips), presets: u.presets && typeof u.presets === 'object' ? u.presets : {} }, enabled: get(OFF) !== '1', bytes };
}
const now = () => snap ??= load();
const changed = () => { snap = load(); listeners.forEach(f => f()); };
function writeEntries(list: Entry[]) { // when the browser's space runs out, the oldest go first
  for (let l = list.slice(0, LIMIT); ; l = l.slice(0, Math.floor(l.length * .8))) { try { localStorage.setItem(HISTORY, JSON.stringify(l)); break; } catch { if (!l.length) break; } }
}
function writeUsage(f: (u: Usage) => void) { const u = structuredClone(now().usage); u.since ||= Date.now(); f(u); try { localStorage.setItem(USAGE, JSON.stringify(u)); } catch {} }

export const history = {
  /** `first` adds a photo; later calls only update it, so a deleted entry stays deleted. */
  record(e: Omit<Entry, 'at' | 'saved'>, first: boolean) {
    const { entries, enabled } = now(), old = entries.find(x => x.id === e.id);
    if (enabled && (first || old)) writeEntries([{ ...e, at: old?.at ?? Date.now(), saved: old?.saved ?? 0 }, ...entries.filter(x => x.id !== e.id)].sort((a, b) => b.at - a.at));
    if (first) writeUsage(u => { u.converted++; });
    changed();
  },
  saved(ids: string[], p: Params, zip: boolean) {
    const set = new Set(ids); if (now().enabled) writeEntries(now().entries.map(e => set.has(e.id) ? { ...e, saved: e.saved + 1 } : e));
    const name = PRESETS.find(x => samePreset(p, x.params))?.title ?? 'Custom settings';
    writeUsage(u => { u.saved += ids.length; if (zip) u.zips++; u.presets[name] = (u.presets[name] ?? 0) + ids.length; }); changed();
  },
  remove(id: string) { writeEntries(now().entries.filter(e => e.id !== id)); changed(); },
  clear() { try { localStorage.removeItem(HISTORY); localStorage.removeItem(USAGE); } catch {} changed(); },
  enable(on: boolean) { try { if (on) localStorage.removeItem(OFF); else localStorage.setItem(OFF, '1'); } catch {} changed(); }
};
function subscribe(f: () => void) { const s = (e: StorageEvent) => { if (!e.key || e.key.startsWith('nir-')) { snap = load(); f(); } }; listeners.add(f); addEventListener('storage', s); return () => { listeners.delete(f); removeEventListener('storage', s); }; }
export const useHistory = () => useSyncExternalStore(subscribe, now, () => EMPTY);
