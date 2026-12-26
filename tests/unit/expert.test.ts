/* Expert: descriptions, typed numbers and the figures under the photo. */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { KNOBS, shown, typed, withLight } from '../../lib/knobs';
import { figures, histogram } from '../../lib/measure';
import { DEFAULTS, PRESETS, RANGE } from '../../lib/presets';

test('every number has a name, a unit, a range and an explanation', () => {
  assert.deepEqual(Object.keys(KNOBS).sort(), Object.keys(RANGE).sort()); assert.equal(new Set(Object.values(KNOBS).map(o => o.label)).size, Object.keys(KNOBS).length);
  for (const [k, o] of Object.entries(KNOBS)) { assert.equal(o.k, k); assert.deepEqual([o.min, o.max], RANGE[k]); assert.ok(o.unit && o.label && o.help.length > 20 && o.help.endsWith('.'), k); for (const { params } of PRESETS) assert.ok(params[o.k] >= o.min && params[o.k] <= o.max, k); }
});
test('typed numbers are read the way people write them, and never leave the range', () => {
  assert.equal(typed(KNOBS.nm, ' 873 '), 873); assert.equal(typed(KNOBS.nm, '5'), 700); assert.equal(typed(KNOBS.nm, '1e99'), 1000); assert.equal(typed(KNOBS.ev, '\u22121,5'), -1.5); assert.equal(typed(KNOBS.soft, '50'), 1.5); for (const bad of ['', ' ', 'abc', '1.2.3', 'NaN', 'Infinity', '720nm']) assert.equal(typed(KNOBS.nm, bad), null, bad);
  for (const o of Object.values(KNOBS)) for (const v of [o.min, o.max]) assert.ok(Math.abs(typed(o, shown(o, v))! - v) < 1e-9, o.k); assert.equal(shown(KNOBS.ev, .5), '+0.5');
});
test('an LED moves the filter to its own light', () => { assert.equal(withLight({ ...DEFAULTS, filter: 'band' }, 'led940').nm, 940); assert.equal(withLight({ ...DEFAULTS, nm: 900 }, 'led850').nm, 830); assert.equal(withLight(DEFAULTS, 'tungsten').nm, 720);
  for (const light of ['led850', 'led940'] as const) for (const filter of ['long', 'band'] as const) assert.ok(figures(withLight({ ...DEFAULTS, filter }, light)).centre > 830, `${light} ${filter} would be dark`); });
test('the brightness spread counts every pixel once', () => {
  const h = histogram(new Uint8ClampedArray([0, 0, 0, 255, 128, 0, 0, 255, 255, 0, 0, 255, 100, 0, 0, 255])); assert.equal(h.bins.reduce((a, b) => a + b), 4); assert.equal(h.bins[0], 1); assert.equal(h.bins[63], 1); assert.equal(h.dark, .25); assert.equal(h.bright, .25);
});
test('the measured values move the way physics says', () => {
  const at = (o: object) => figures({ ...DEFAULTS, ...o }), base = at({}); assert.ok(base.centre > 720 && base.centre < 900); assert.ok(at({ nm: 850 }).centre > base.centre); assert.ok(at({ nm: 850 }).caught < base.caught); assert.ok(at({ nm: 850 }).depth > base.depth); assert.ok(at({ sensor: 'enhanced' }).caught > base.caught);
  assert.ok(at({ lightLevel: -3 }).clean < base.clean); assert.ok(at({ lightLevel: -5, read: 20 }).clean < at({ lightLevel: -5, read: 0 }).clean); assert.ok(Math.abs(at({ light: 'led850', filter: 'band', nm: 850 }).centre - 850) < 5);
});
