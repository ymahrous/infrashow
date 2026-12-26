import assert from 'node:assert/strict';
import { test } from 'node:test';
import { crc32 } from 'node:zlib';
import { EXPORT_DEFAULTS, exportName, restoreExport } from '../../lib/export';
import { DEFAULTS, PRESETS, RANGE, restore, samePreset } from '../../lib/presets';
import { ZipWriter } from '../../lib/zip';

test('ZIP files are valid, and equal names are kept apart', async () => {
  const z = new ZipWriter(), files = [['a.png', 'one'], ['a.png', 'two'], ['Été 夏.png', 'three']]; for (const [n, t] of files) await z.add(n, new Blob([t]));
  const b = Buffer.from(await z.finish().arrayBuffer()), end = b.length - 22; assert.equal(b.readUInt32LE(end), 0x06054b50); assert.equal(b.readUInt16LE(end + 10), 3); const names: string[] = [];
  for (let i = 0, o = b.readUInt32LE(end + 16); i < 3; i++) { assert.equal(b.readUInt32LE(o), 0x02014b50); const len = b.readUInt16LE(o + 28), size = b.readUInt32LE(o + 24), at = b.readUInt32LE(o + 42); names.push(b.toString('utf8', o + 46, o + 46 + len));
    assert.equal(b.readUInt32LE(at), 0x04034b50); const data = b.subarray(at + 30 + len, at + 30 + len + size); assert.equal(data.toString(), files[i][1]); assert.equal(crc32(data), b.readUInt32LE(o + 16)); o += 46 + len; }
  assert.deepEqual(names, ['a.png', 'a (2).png', 'Été 夏.png']);
});
test('saved settings survive, damaged ones fall back', () => {
  for (const { params } of PRESETS) assert.ok(samePreset(restore(JSON.stringify(params)), params));
  for (const bad of [null, '', '{', '5', '[]', '{"nm":"x","light":"moon"}']) assert.deepEqual(restore(bad), DEFAULTS);
  assert.deepEqual(restoreExport('{'), EXPORT_DEFAULTS); assert.equal(restoreExport('{"size":99999}').size, 2600);
});
test('file names are safe', () => { assert.equal(exportName('../a/b:c*', DEFAULTS, EXPORT_DEFAULTS), 'abc NIR 720nm.png'); assert.equal(exportName('***', DEFAULTS, { ...EXPORT_DEFAULTS, format: 'jpeg', content: 'pair' }), 'photo NIR 720nm comparison.jpg'); });
test('history survives a full browser store by dropping the oldest', async () => {
  const m = new Map<string, string>(), LIMIT = 60000;
  Object.assign(globalThis, { localStorage: { get length() { return m.size; }, key: (i: number) => [...m.keys()][i] ?? null, getItem: (k: string) => m.get(k) ?? null, removeItem: (k: string) => void m.delete(k), setItem: (k: string, v: string) => { if (v.length > LIMIT) throw new Error('quota'); m.set(k, v); } } });
  const { history } = await import('../../lib/history'); history.choose(true); const pic = 'data:image/jpeg;base64,' + 'A'.repeat(2000), list = () => JSON.parse(m.get('nir-history') ?? '[]') as { id: string }[];
  for (let i = 0; i < 40; i++) history.record({ id: `p${i}`, name: 'x', w: 1, h: 1, before: pic, after: pic, params: DEFAULTS }, true);
  assert.ok(list().length > 5 && list().length < 40); assert.ok(m.get('nir-history')!.length <= LIMIT); assert.ok(list().some(e => e.id === 'p39')); assert.equal(JSON.parse(m.get('nir-usage')!).converted, 40);
  history.remove('p39'); history.record({ id: 'p39', name: 'x', w: 1, h: 1, before: pic, after: pic, params: DEFAULTS }, false); assert.ok(!list().some(e => e.id === 'p39'), 'a deleted entry stays deleted');
  history.clear(); assert.equal(list().length, 0);
});
test('history keeps nothing before a yes, and nothing after a no', async () => {
  const m = new Map<string, string>(); Object.assign(globalThis, { localStorage: { get length() { return m.size; }, key: (i: number) => [...m.keys()][i] ?? null, getItem: (k: string) => m.get(k) ?? null, removeItem: (k: string) => void m.delete(k), setItem: (k: string, v: string) => void m.set(k, v) } });
  const { history } = await import('../../lib/history'), pic = 'data:image/jpeg;base64,AA', add = (id: string) => history.record({ id, name: id, w: 1, h: 1, before: pic, after: pic, params: DEFAULTS }, true), ids = () => (JSON.parse(m.get('nir-history') ?? '[]') as { id: string }[]).map(e => e.id);
  history.clear(); // forget the previous test
  add('early'); assert.deepEqual([...m.keys()], []); history.choose(false); add('later'); assert.deepEqual([...m.keys()], ['nir-history-choice']);
  history.choose(true); add('kept'); assert.deepEqual(ids(), ['kept']); m.delete('nir-history-choice'); history.remove('kept'); add('waiting'); assert.deepEqual(ids(), []); history.choose(true); assert.deepEqual(ids(), ['waiting']);
});
test('stored numbers stay within what the controls allow', () => {
  const p = restore('{"nm":1e300,"width":-5,"ev":99,"grain":-3,"read":1e9,"falloff":1e9}'); assert.deepEqual([p.nm, p.width, p.ev, p.grain, p.read, p.falloff], [1000, 10, 2, 0, 20, 2]); assert.deepEqual(Object.keys(RANGE).sort(), Object.entries(DEFAULTS).filter(([, v]) => typeof v === 'number').map(([k]) => k).sort());
  assert.ok(exportName('x'.repeat(5000), DEFAULTS, EXPORT_DEFAULTS).length < 130); assert.doesNotMatch(exportName('../../etc\\passwd\0', DEFAULTS, EXPORT_DEFAULTS), /[\\/\0]|\.\./);
});
