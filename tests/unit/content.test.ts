/* What the site says must match what the app does. */
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { ALL } from '../../lib/faq';
import { PRESETS } from '../../lib/presets';
import { INDEXED, LEGAL_UPDATED, OWNER, UPDATED, monthYear } from '../../lib/site';

const read = (f: string) => readFileSync(f, 'utf8'), app = ['Simulator', 'Controls', 'ExpertControls', 'Bench', 'MaterialPanel', 'HistoryAsk', 'HistoryView'].map(f => read(`components/${f}.tsx`)).join('\n'), guide = read('app/how-to-use/page.tsx'), privacy = read('app/privacy/page.tsx'), terms = read('app/terms/page.tsx');

test('the beginner guide names every look and only real buttons', () => {
  for (const { title } of PRESETS) assert.ok(guide.includes(`<strong>${title}</strong>`), title);
  for (const label of ['Open a photo', 'Try the sample', 'Fix areas', 'Undo', 'Save photo', 'Save all', 'Saving options', 'Simple', 'Expert', 'Light', 'Filter', 'Camera', 'Picture']) { assert.ok(guide.includes(label), `guide: ${label}`); assert.ok(app.includes(label), `app: ${label}`); }
});
test('answers name real looks and stay short enough to quote', () => {
  const text = ALL.map(x => x.a).join(' '); for (const old of ['IR photography', 'Materials view', 'Machine vision', 'Night security']) assert.ok(!text.includes(old), old);
  for (const { q, a } of ALL) { const n = a.split(/\s+/).length; assert.ok(n >= 12 && n <= 75, `${q} ${n} words`); assert.match(q, /\?/); } assert.equal(new Set(ALL.map(x => x.q)).size, ALL.length);
});
test('the privacy policy covers what privacy laws ask for', () => {
  for (const part of ['Who is responsible', 'What stays on your device', 'What the web host receives', 'How visits are measured', 'Vercel Web Analytics', 'Vercel Speed Insights', 'Only if you agree', 'Privacy choices', 'Global Privacy Control', 'IP address', 'legitimate interest', 'United States', 'how long', 'If you open an issue', 'Your rights', 'withdraw consent', 'data protection authority', 'Children', 'Changes']) assert.ok(privacy.includes(part), part);
});
test('the privacy policy lists everything the app stores', () => {
  const keys = new Set([...['lib/history.ts', 'lib/consent.ts', 'components/Workspace.tsx'].map(read).join('\n').matchAll(/'(nir-[\w-]+)'/g)].map(m => m[1])); keys.delete('nir-');
  assert.deepEqual([...keys].sort(), ['nir-camera', 'nir-export', 'nir-history', 'nir-history-choice', 'nir-measure', 'nir-mode', 'nir-usage'], 'a new storage key needs a line in the privacy policy, then an update here'); for (const w of ['settings', 'history', 'answer', 'usage counts']) assert.ok(privacy.includes(w), w);
});
test('the terms protect both sides', () => {
  assert.equal(OWNER, 'InfraShow'); for (const part of ['stay yours', 'estimates', 'medical, forensic, security', 'All rights are reserved', 'As far as the law allows', 'cannot be limited by law', 'as a consumer']) assert.ok(terms.includes(part), part);
});
test('page titles and descriptions fit search results', () => { for (const p of INDEXED) { const t = `${p.title} | InfraShow`.length; assert.ok(t >= 30 && t <= 65, `${p.path} title ${t}`); assert.ok(p.description.length >= 110 && p.description.length <= 160, `${p.path} description ${p.description.length}`); } });
test('people see the month and year of an update, machines the full date', () => {
  assert.equal(monthYear('2026-12-26'), 'December 2026'); assert.equal(monthYear('2027-01-01'), 'January 2027'); assert.equal(monthYear('2027-01-31'), 'January 2027'); for (const d of [UPDATED, LEGAL_UPDATED]) assert.match(d, /^\d{4}-\d\d-\d\d$/);
});
test('no page promises less measuring than there is, and visitors are never identified', () => {
  const layout = read('app/layout.tsx') + read('components/Measure.tsx'); assert.match(layout, /\{allowed && <><Analytics beforeSend=\{only\} \/><SpeedInsights beforeSend=\{only\} \/><\/>\}/); for (const f of ['app/about/page.tsx', 'app/behind-the-scenes/page.tsx', 'app/privacy/page.tsx', 'lib/site.ts', 'lib/faq.ts', 'README.md']) assert.doesNotMatch(read(f), /\b(no|or)\b[^.]{0,40}\btrackers\b/i, f);
  assert.doesNotMatch(layout + app, /@vercel\/analytics'|identify\(|enableCookie|track\(/); assert.match(privacy, /on the basis of your consent/);
});
