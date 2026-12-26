'use client';
/* Open photos and camera settings. Lives in the layout, so moving between pages keeps the work. */
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { analyse, matte } from '@/lib/nir';
import type { Analysis, Matte, Params } from '@/lib/nir';
import { EXPORT_DEFAULTS, exportName, exportPhoto, restoreExport } from '@/lib/export';
import type { ExportOptions } from '@/lib/export';
import { history } from '@/lib/history';
import { loadImage, pause, readPixels, saveBlob, thumbnail, toCanvas } from '@/lib/image';
import type { Pixels } from '@/lib/image';
import { renderNir } from '@/lib/pipeline';
import { DEFAULTS, restore } from '@/lib/presets';
import { ZipWriter } from '@/lib/zip';

export interface Photo { id: string; file: File; name: string; w: number; h: number; before: string; after: string; /** settings the output was made with */ made: string; /** goes up when materials are edited */ rev: number; labels: Uint8Array | null }
export interface Scene { id: string; img: HTMLImageElement; photo: Pixels; low: Pixels; analysis: Analysis; matte: Matte }
/** Simple shows the looks, Expert every setting with numbers and graphs. */
export type Mode = 'simple' | 'expert';
export interface Job { done: number; total: number }
interface Value {
  photos: Photo[]; active: string | null; params: Params; options: ExportOptions; status: string; job: Job | null; pending: number;
  mode: Mode; setMode(m: Mode): void;
  setActive(id: string): void; setParams(p: Params): void; setOptions(o: ExportOptions): void; add(files: Iterable<File>): void; remove(id: string): void; clear(): void;
  scene(id: string): Promise<Scene>; relabel(id: string, s: Scene): void; save(id: string): void; saveAll(): void; cancel(): void;
}
export const MAX_PHOTOS = 60;
const PREVIEW = 1100, ANALYSIS = 480, KEEP = 4, SETTINGS = 'nir-camera', OPTIONS = 'nir-export', MODE = 'nir-mode';
const Ctx = createContext<Value | null>(null);
export const useWorkspace = () => { const v = useContext(Ctx); if (!v) throw new Error('Workspace missing'); return v; };
const stamp = (p: Params, x: { rev: number }) => JSON.stringify(p) + x.rev;
let count = 0; const newId = () => `${Date.now().toString(36)}-${(++count).toString(36)}-${Math.random().toString(36).slice(2, 7)}`;
const MAX_BYTES = 200e6;
/* SVG is a document that can hold code, not a photo, so it stays out. */
const isImage = (f: File) => f.size <= MAX_BYTES && !/svg/i.test(f.type + f.name.slice(-5)) && (f.type.startsWith('image/') || /\.(jpe?g|png|webp|gif|bmp|avif|heic|heif|tiff?)$/i.test(f.name));

export default function Workspace({ children }: { children: React.ReactNode }) {
  const [photos, setPhotos] = useState<Photo[]>([]), [active, setActive] = useState<string | null>(null), [params, setP] = useState<Params>(DEFAULTS), [options, setO] = useState<ExportOptions>(EXPORT_DEFAULTS), [mode, setM] = useState<Mode>('simple');
  const [status, setStatus] = useState(''), [job, setJob] = useState<Job | null>(null);
  const live = useRef({ photos, params, active, options }); live.current = { photos, params, active, options };
  const scenes = useRef(new Map<string, Promise<Scene>>()), stop = useRef(false), running = useRef(false);

  useEffect(() => { try { setP(restore(localStorage.getItem(SETTINGS))); setO(restoreExport(localStorage.getItem(OPTIONS))); setM(localStorage.getItem(MODE) === 'expert' ? 'expert' : 'simple'); } catch {} }, []);
  const setParams = useCallback((p: Params) => { setP(p); try { localStorage.setItem(SETTINGS, JSON.stringify(p)); } catch {} }, []);
  const setMode = useCallback((m: Mode) => { setM(m); try { localStorage.setItem(MODE, m); } catch {} }, []);
  const setOptions = useCallback((o: ExportOptions) => { setO(o); try { localStorage.setItem(OPTIONS, JSON.stringify(o)); } catch {} }, []);

  /* A decoded photo with its material map takes many megabytes, so only the last few are kept; the rest are rebuilt when needed. */
  const scene = useCallback((id: string): Promise<Scene> => {
    const m = scenes.current, hit = m.get(id); if (hit) { m.delete(id); m.set(id, hit); return hit; }
    const made = (async () => { const x = live.current.photos.find(p => p.id === id); if (!x) throw new Error('removed');
      const img = await loadImage(x.file); await pause(); const photo = readPixels(img, PREVIEW), low = readPixels(img, ANALYSIS), analysis = analyse(low.px, low.w, low.h);
      if (x.labels) analysis.user.set(x.labels); return { id, img, photo, low, analysis, matte: matte(analysis) }; })();
    m.set(id, made); made.catch(() => m.delete(id)); while (m.size > KEEP) m.delete(m.keys().next().value!); return made;
  }, []);
  const relabel = useCallback((id: string, s: Scene) => { scenes.current.set(id, Promise.resolve(s)); const labels = s.analysis.user.slice(); setPhotos(l => l.map(x => x.id === id ? { ...x, labels, rev: x.rev + 1 } : x)); }, []);

  const add = useCallback((files: Iterable<File>) => {
    const all = [...files]; if (!all.length) return; const ok = all.filter(isImage), room = MAX_PHOTOS - live.current.photos.length, use = ok.slice(0, Math.max(0, room));
    const fresh = use.map((file): Photo => ({ id: newId(), file, name: file.name.replace(/\.[^.]+$/, '') || 'photo', w: 0, h: 0, before: '', after: '', made: '', rev: 0, labels: null }));
    if (fresh.length) { setPhotos(l => [...l, ...fresh]); setActive(fresh[0].id); }
    setStatus(ok.length > use.length ? `Up to ${MAX_PHOTOS} photos fit at once, so ${ok.length - use.length} were left out.` : ok.length < all.length ? `${all.length - ok.length} of the files are not photos or are over 200 MB, and were skipped.` : '');
  }, []);
  const remove = useCallback((id: string) => { const s = live.current, i = s.photos.findIndex(x => x.id === id); if (i < 0) return; scenes.current.delete(id); s.photos = s.photos.filter(x => x.id !== id); setPhotos(l => l.filter(x => x.id !== id));
    if (s.active === id) setActive(s.active = s.photos[Math.min(i, s.photos.length - 1)]?.id ?? null); /* the open photo is never left empty while others remain */ }, []);
  const clear = useCallback(() => { scenes.current.clear(); setPhotos([]); setActive(null); setStatus(''); }, []);

  /* Background pass: brings every card up to date, the open photo first, one at a time. */
  const work = photos.map(x => x.id + x.rev).join(), exporting = !!job;
  useEffect(() => {
    if (exporting) return; let off = false;
    const t = setTimeout(async () => {
      while (!off) {
        const s = live.current, stale = (x: Photo) => x.made !== stamp(s.params, x), x = s.photos.find(x => x.id === s.active && stale(x)) ?? s.photos.find(stale); if (!x) break;
        try { const sc = await scene(x.id); await pause(); if (off) break; const p = s.params, out = toCanvas(renderNir(sc.low, sc.matte, p)), made = stamp(p, x), first = !x.made;
          const next = { before: x.before || thumbnail(sc.low.canvas, 420), after: thumbnail(out, 420), w: sc.img.naturalWidth, h: sc.img.naturalHeight, made };
          live.current.photos = live.current.photos.map(q => q.id === x.id ? { ...q, ...next } : q); setPhotos(l => l.map(q => q.id === x.id ? { ...q, ...next } : q));
          history.record({ id: x.id, name: x.name, w: next.w, h: next.h, before: thumbnail(sc.low.canvas, 260, .65), after: thumbnail(out, 260, .65), params: p }, first);
        } catch { if (off) break; remove(x.id); setStatus(`“${x.file.name}” could not be read as an image, or is too large. Try a JPEG, PNG or WebP.`); }
        await pause();
      }
    }, 200);
    return () => { off = true; clearTimeout(t); };
  }, [params, work, exporting, scene, remove]);

  const save = useCallback(async (id: string) => {
    const x = live.current.photos.find(p => p.id === id); if (!x || running.current) return; running.current = true; const { params: p, options: o } = live.current; setJob({ done: 0, total: 1 }); setStatus('Rendering at full size'); await pause(40);
    try { const s = await scene(id), r = await exportPhoto(s.img, s.matte, p, o); saveBlob(r.blob, exportName(x.name, p, o)); history.saved([id], p, false); setStatus(`Saved, ${r.w} × ${r.h} px.`); }
    catch { setStatus('The image could not be saved. Try a smaller size.'); } finally { running.current = false; setJob(null); }
  }, [scene]);
  const saveAll = useCallback(async () => {
    if (running.current) return; running.current = true; stop.current = false; const { photos: list, params: p, options: o } = live.current, zip = new ZipWriter(), done: string[] = []; let failed = 0; setJob({ done: 0, total: list.length }); setStatus('Preparing the ZIP');
    try {
      for (const [i, x] of list.entries()) { await pause(40); if (stop.current) break;
        try { const s = await scene(x.id), r = await exportPhoto(s.img, s.matte, p, o); await zip.add(exportName(x.name, p, o), r.blob); done.push(x.id); } catch { failed++; } setJob({ done: i + 1, total: list.length }); }
      if (stop.current) setStatus('ZIP cancelled.'); else if (!done.length) setStatus('The photos could not be saved. Try a smaller size.');
      else { await zip.add('settings.json', new Blob([JSON.stringify(p, null, 2)])); const d = new Date(), two = (n: number) => `${n}`.padStart(2, '0'); saveBlob(zip.finish(), `NIR photos ${d.getFullYear()}-${two(d.getMonth() + 1)}-${two(d.getDate())}.zip`);
        history.saved(done, p, true); setStatus(`Saved ${done.length} photos in one ZIP.${failed ? ` ${failed} could not be rendered.` : ''}`); }
    } catch { setStatus('The ZIP could not be made. Try a smaller size or fewer photos.'); } finally { running.current = false; setJob(null); }
  }, [scene]);
  const cancel = useCallback(() => { stop.current = true; }, []);
  useEffect(() => { if (!exporting) return; const f = (e: BeforeUnloadEvent) => e.preventDefault(); addEventListener('beforeunload', f); return () => removeEventListener('beforeunload', f); }, [exporting]);

  const pending = photos.filter(x => x.made !== stamp(params, x)).length;
  const value = useMemo<Value>(() => ({ photos, active, params, options, status, job, pending, mode, setMode, setActive, setParams, setOptions, add, remove, clear, scene, relabel, save, saveAll, cancel }),
    [photos, active, params, options, status, job, pending, mode, setMode, setParams, setOptions, add, remove, clear, scene, relabel, save, saveAll, cancel]);
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}
