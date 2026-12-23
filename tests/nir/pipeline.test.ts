/* The whole chain on made-up scenes with a known answer. */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { IX, LIN, M, MATS, analyse, buildLuts, curve, expose, lam, matte, reflect, system } from '../../lib/nir';
import type { Params } from '../../lib/nir';
import { DEFAULTS, PRESETS } from '../../lib/presets';

const W = 240, H = 160, all = MATS.map((_, i) => i);
const read = (id: string, rgb: number[], p: Params) => { const w = system(p).w, [r, g, b] = rgb.map(v => LIN[v]); return curve(id, r, g, b).reduce((s, v, i) => s + v * w[i], 0); };
function scene(): Uint8ClampedArray { // blue sky over textured grass
  const px = new Uint8ClampedArray(W * H * 4); let s = 3; const rnd = () => (s = (s * 1103515245 + 12345) % 2147483648) / 2147483648;
  for (let i = 0; i < W * H; i++) { const y = i / W | 0, k = rnd() * 50 - 25, c = y < 70 ? [92 + y / 4, 148 + y / 5, 222] : [78 + k, 112 + k, 44 + k * .6]; px.set([c[0], c[1], c[2], 255], i * 4); } return px;
}
function run(p: Params, px = scene()) { const mt = matte(analyse(px, W, H)), sys = system(p); const sig = reflect(px, W, H, mt, buildLuts(sys, all, p)); return { mt, sig, out: expose(sig, W, H, sys, p, px, new Uint8ClampedArray(px.length)) }; }
const avg = (o: ArrayLike<number>, y0: number, y1: number, step = 4) => { let s = 0; for (let i = y0 * W; i < y1 * W; i++) s += o[i * step]; return s / ((y1 - y0) * W); };

test('a white surface reads 1 for every light, filter and sensor', () => {
  for (const light of ['sun', 'tungsten', 'led850', 'led940'] as const) for (const sensor of ['standard', 'enhanced'] as const) for (const filter of ['long', 'band'] as const) for (const nm of [700, 850, 1000]) {
    const s = system({ ...DEFAULTS, light, sensor, filter, nm }); assert.ok(Math.abs(s.w.reduce((a, b) => a + b, 0) - 1) < 1e-9, `${light} ${filter} ${nm}`); assert.ok(s.qe > 0 && s.qe < 1); }
});
test('filters pass and block where they should', () => {
  const long = system({ ...DEFAULTS, nm: 830 }).F, band = system({ ...DEFAULTS, filter: 'band', nm: 850, width: 50 }).F, at = (l: number) => lam.indexOf(l);
  assert.ok(long[at(780)] < .001 && long[at(880)] > .94 && band[at(850)] > .9 && band[at(780)] < .001 && band[at(920)] < .001);
});
test('materials rank as they do in real infrared photos', () => {
  const p: Params = { ...DEFAULTS, filter: 'band', nm: 850, width: 40 }, leaf = read('foliage', [88, 110, 50], p), sky = read('sky', [100, 150, 220], p), lake = read('water', [60, 90, 110], p), tar = read('carbon', [60, 60, 62], p), cotton = read('fabric', [28, 28, 32], p);
  assert.ok(leaf > .3 && leaf < .75, `leaf ${leaf}`); assert.ok(sky < .15 && lake < .1 && tar < .15); assert.ok(leaf > 3 * sky && leaf > 3 * lake); assert.ok(cotton > 2.5 * tar, 'dyed black cotton turns lighter than asphalt');
});
test('water darkens and leaves stay bright as the wavelength rises', () => {
  const at = (nm: number) => ({ ...DEFAULTS, filter: 'band' as const, nm, width: 20 });
  assert.ok(read('water', [60, 90, 110], at(940)) < read('water', [60, 90, 110], at(720))); assert.ok(read('foliage', [88, 110, 50], at(850)) > 2 * read('foliage', [88, 110, 50], at(700)));
});
test('sky and grass are recognised, and swap brightness in infrared', () => {
  const { mt, out } = run(DEFAULTS); assert.ok(mt.share[IX.sky] > .35 && mt.share[IX.foliage] > .45, [...mt.share].map(v => v.toFixed(2)).join()); assert.ok(avg(out, 80, 155) > avg(out, 5, 60) * 1.5);
});
test('an LED on the camera cannot light the sky', () => { const { out } = run(PRESETS.find(x => x.id === 'night')!.params); assert.ok(avg(out, 5, 55) < 40); });
test('a hand-set material overrides the guess', () => {
  const px = scene(), A = analyse(px, W, H); A.user.fill(IX.water, 0, 60 * W); assert.ok(matte(A).share[IX.water] > .35); assert.equal(A.auto.length, W * H * M);
});
test('noise follows photon statistics: four times the light, half the noise', () => {
  const px = new Uint8ClampedArray(W * H * 4).fill(200), sd = (lightLevel: number) => { const p = { ...DEFAULTS, lightLevel, vignette: 0, glow: 0, soft: 0, contrast: 0, ev: -1 }, o = expose(new Float32Array(W * H).fill(.4), W, H, system(p), p, px, new Uint8ClampedArray(px.length)), m = avg(o, 0, H); let s = 0; for (let i = 0; i < W * H; i++) s += (o[i * 4] - m) ** 2; return Math.sqrt(s / (W * H)); };
  const ratio = sd(-3) / sd(-1); assert.ok(ratio > 1.85 && ratio < 2.2, `ratio ${ratio}`);
});
test('every preset gives a clean, repeatable image', () => {
  for (const { id, params } of PRESETS) { const a = run(params), b = run(params); assert.deepEqual(a.out, b.out, id); assert.ok(a.sig.every(Number.isFinite), id); for (let i = 3; i < a.out.length; i += 4) assert.equal(a.out[i], 255); const m = avg(a.out, 0, H); assert.ok(m > 15 && m < 235, `${id} ${m}`); }
});
