import { useSyncExternalStore } from 'react';

/* The visitor's answer about measuring visits. Nothing is measured before a yes, and a no works from the next moment on. */
const KEY = 'nir-measure', listeners = new Set<() => void>();
type Answer = 'yes' | 'no' | 'none';
let memory: Answer = 'none', open = false; // memory covers browsers that refuse storage

function answer(): Answer {
  let a: string | null = null; try { a = localStorage.getItem(KEY); } catch {} if (a === 'yes' || a === 'no') return a; if (memory !== 'none') return memory;
  return (navigator as { globalPrivacyControl?: boolean }).globalPrivacyControl ? 'no' : 'none'; // the browser already said no for this person
}
const changed = () => listeners.forEach(f => f());
export const consent = {
  allowed: () => answer() === 'yes',
  choose(yes: boolean) { memory = yes ? 'yes' : 'no'; open = false; try { localStorage.setItem(KEY, memory); } catch {} changed(); },
  reopen() { open = true; changed(); }
};
function subscribe(f: () => void) { const s = (e: StorageEvent) => { if (!e.key || e.key === KEY) { memory = 'none'; f(); } }; listeners.add(f); addEventListener('storage', s); return () => { listeners.delete(f); removeEventListener('storage', s); }; }
/** `ask` is true while the banner should show. Before the page is ready both are false. */
export function useConsent() { const s = useSyncExternalStore(subscribe, () => `${answer()} ${open}`, () => 'no false'), [a, o] = s.split(' '); return { allowed: a === 'yes', ask: a === 'none' || o === 'true', reopened: o === 'true' }; }
