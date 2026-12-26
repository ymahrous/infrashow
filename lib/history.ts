import { useSyncExternalStore } from 'react';
import { PRESETS, samePreset } from './presets';
import type { Params } from './nir';

export interface Entry { id: string; name: string; at: number; w: number; h: number; before: string; after: string; params: Params; saved: number }
export interface Usage { since: number; converted: number; saved: number; zips: number; presets: Record<string, number> }
const HISTORY = 'nir-history', USAGE = 'nir-usage', CHOICE = 'nir-history-choice', LIMIT = 60;
export const HISTORY_LIMIT = LIMIT;

/* Previews and counts are kept only after the visitor says yes. Until then they wait in memory and vanish with the tab. */
const waiting = new Map<string, Entry>(); let early = 0;

/* one cached copy, shared by every component and kept in step with other tabs */
interface Snap { entries: Entry[]; usage: Usage; /** null until the visitor has answered */ choice: boolean | null; bytes: number }
const EMPTY: Snap = { entries: [], usage: { since: 0, converted: 0, saved: 0, zips: 0, presets: {} }, choice: null, bytes: 0 };
let snap: Snap | null = null; const listeners = new Set<() => void>();
const get = (k: string) => { try { return localStorage.getItem(k); } catch { return null; } };
const parse = <T,>(k: string, fallback: T): T => { try { return JSON.parse(get(k) ?? 'null') ?? fallback; } catch { return fallback; } };
const PICTURE = /^data:image\/(jpeg|png);base64,[A-Za-z0-9+/=]*$/;
const isEntry = (e: Entry) => !!e && typeof e.id === 'string' && typeof e.name === 'string' && typeof e.at === 'number' && !!e.params && [e.before, e.after].every(s => typeof s === 'string' && PICTURE.test(s)) && [e.w, e.h, e.saved].every(Number.isFinite);

function load(): Snap {
  const raw = parse<Entry[]>(HISTORY, []), u = parse<Partial<Usage>>(USAGE, {}), num = (v: unknown) => typeof v === 'number' && Number.isFinite(v) ? v : 0;
  let bytes = 0; try { for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i)!; if (k.startsWith('nir-')) bytes += k.length + (get(k)?.length ?? 0); } } catch {}
  return { entries: Array.isArray(raw) ? raw.filter(isEntry) : [], usage: { since: num(u.since), converted: num(u.converted), saved: num(u.saved), zips: num(u.zips), presets: u.presets && typeof u.presets === 'object' ? u.presets : {} }, choice: get(CHOICE) === 'yes' ? true : get(CHOICE) === 'no' ? false : null, bytes };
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
    const { entries, choice } = now(), old = entries.find(x => x.id === e.id);
    if (choice === null) { const w = waiting.get(e.id); if (first || w) waiting.set(e.id, { ...e, at: w?.at ?? Date.now(), saved: w?.saved ?? 0 }); if (first) early++; return; }
    if (!choice) return;
    if ( (first || old)) writeEntries([{ ...e, at: old?.at ?? Date.now(), saved: old?.saved ?? 0 }, ...entries.filter(x => x.id !== e.id)].sort((a, b) => b.at - a.at));
    if (first) writeUsage(u => { u.converted++; });
    changed();
  },
  saved(ids: string[], p: Params, zip: boolean) {
    const set = new Set(ids), { choice } = now(); if (choice === null) for (const id of ids) { const w = waiting.get(id); if (w) w.saved++; }
    if (!choice) return; writeEntries(now().entries.map(e => set.has(e.id) ? { ...e, saved: e.saved + 1 } : e));
    const name = PRESETS.find(x => samePreset(p, x.params))?.title ?? 'Custom settings';
    writeUsage(u => { u.saved += ids.length; if (zip) u.zips++; u.presets[name] = (u.presets[name] ?? 0) + ids.length; }); changed();
  },
  remove(id: string) { writeEntries(now().entries.filter(e => e.id !== id)); changed(); },
  clear() { try { localStorage.removeItem(HISTORY); localStorage.removeItem(USAGE); } catch {} changed(); },
  choose(keep: boolean) {
    try { localStorage.setItem(CHOICE, keep ? 'yes' : 'no'); } catch {} snap = load();
    if (keep && waiting.size) writeEntries([...waiting.values(), ...now().entries].sort((a, b) => b.at - a.at)); if (keep && early) writeUsage(u => { u.converted += early; }); waiting.clear(); early = 0; changed();
  }
};
function subscribe(f: () => void) { const s = (e: StorageEvent) => { if (!e.key || e.key.startsWith('nir-')) { snap = load(); f(); } }; listeners.add(f); addEventListener('storage', s); return () => { listeners.delete(f); removeEventListener('storage', s); }; }
export const useHistory = () => useSyncExternalStore(subscribe, now, () => EMPTY);
