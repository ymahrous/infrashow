import { expect, test as base } from '@playwright/test';
import type { Download, Page } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { INDEXED } from '../../lib/site';
import { photo } from './photo';

const PATHS = [...INDEXED.map(p => `.${p.path}`), './history']; // new pages are tested without editing this file

/* Every test also fails on a page error, a console error or a request to another host. */
const test = base.extend<{ clean: void }>({ clean: [async ({ page, baseURL }, use) => {
  const seen: string[] = [], host = new URL(baseURL!).host;
  await page.route('**/_vercel/**', r => r.fulfill({ contentType: 'text/javascript', body: '' })); // only Vercel serves these scripts
  page.on('pageerror', e => seen.push(e.message)); page.on('console', m => { if (m.type() === 'error' && !m.text().includes('127.0.0.2')) seen.push(m.text()); }); page.on('request', r => { if (r.url().startsWith('http') && new URL(r.url()).host !== host && !r.url().includes('127.0.0.2')) seen.push(`request to ${r.url()}`); });
  await use(); expect(seen).toEqual([]);
}, { auto: true }] });

const cards = (p: Page) => p.locator('.cards li'), outputs = (p: Page) => p.locator('.cards li span:nth-child(2) img');
const open = async (p: Page, files: ReturnType<typeof photo>[]) => { await p.goto('./'); await p.locator('#file').setInputFiles(files); await expect(p.locator('.stage canvas').first()).toBeVisible(); };
const bytes = async (d: Download) => readFileSync((await d.path())!);
const nav = (p: Page, name: string) => p.getByRole('navigation', { name: 'Main' }).getByRole('link', { name }).click();

test('one photo: grass turns brighter than sky, and the saved PNG has full size', async ({ page }) => {
  await open(page, [photo('meadow.png')]); await expect(cards(page)).toHaveCount(0);
  await expect.poll(() => page.locator('.stage canvas').first().evaluate((c: HTMLCanvasElement) => { const x = c.getContext('2d')!, m = (y: number) => { const d = x.getImageData(0, y, c.width, 40).data; let s = 0; for (let i = 0; i < d.length; i += 4) s += d[i]; return s / (d.length / 4); }; return m(240) / Math.max(1, m(40)); })).toBeGreaterThan(1.3);
  const wait = page.waitForEvent('download'); await page.getByRole('button', { name: 'Save photo' }).click(); const d = await wait, b = await bytes(d);
  expect(d.suggestedFilename()).toBe('meadow NIR 720nm.png'); expect(b.toString('latin1', 1, 4)).toBe('PNG'); expect([b.readUInt32BE(16), b.readUInt32BE(20)]).toEqual([480, 320]);
});
test('many photos: previews for each, settings reach all, one ZIP', async ({ page }) => {
  await open(page, [photo('a.png'), photo('b.png', 320, 480, 2), photo('a.png', 400, 300, 3)]); await expect(cards(page)).toHaveCount(3); await expect(outputs(page)).toHaveCount(3);
  const before = await outputs(page).nth(2).getAttribute('src'); await page.getByRole('button', { name: /Night camera/ }).click(); await expect.poll(() => outputs(page).nth(2).getAttribute('src')).not.toBe(before);
  const wait = page.waitForEvent('download'); await page.getByRole('button', { name: 'Save all 3 photos' }).click(); const d = await wait, b = await bytes(d); expect(d.suggestedFilename()).toMatch(/^NIR photos \d{4}-\d\d-\d\d\.zip$/);
  expect(b.readUInt32LE(0)).toBe(0x04034b50); expect(b.readUInt16LE(b.length - 12)).toBe(4); for (const n of ['a NIR 940nm.png', 'a NIR 940nm (2).png', 'b NIR 940nm.png', 'settings.json']) expect(b.includes(n)).toBe(true);
});
test('views, material edits and undo', async ({ page }) => {
  await open(page, [photo('a.png')]); const views = page.getByRole('group', { name: 'View' });
  for (const v of ['Side by side', 'Infrared only', 'Compare', 'Fix areas']) { await views.getByRole('button', { name: v }).click(); await expect(views.getByRole('button', { name: v })).toHaveAttribute('aria-pressed', 'true'); }
  const metal = page.locator('.chips button', { hasText: 'Metal' }); await metal.click(); await page.locator('.stage').scrollIntoViewIfNeeded(); const r = (await page.locator('.stage').boundingBox())!;
  await page.mouse.move(r.x + r.width * .3, r.y + r.height * .3); await page.mouse.down(); await page.mouse.move(r.x + r.width * .7, r.y + r.height * .3, { steps: 6 }); await page.mouse.up(); await expect(metal.locator('small')).toBeVisible();
  await nav(page, 'History'); await expect(page.locator('.stats')).toBeVisible(); await nav(page, 'Simulator'); await views.getByRole('button', { name: 'Fix areas' }).click(); await expect(metal.locator('small')).toBeVisible();
  await page.getByRole('button', { name: 'Undo all' }).click(); await expect(metal.locator('small')).toHaveCount(0); await page.getByRole('button', { name: 'Undo', exact: true }).click(); await expect(metal.locator('small')).toBeVisible();
});
test('a file that is not an image is reported, the rest still work', async ({ page }) => {
  await open(page, [photo('good.png')]); await page.locator('#file').setInputFiles([{ name: 'broken.png', mimeType: 'image/png', buffer: Buffer.from('no') }, photo('good2.png', 300, 200, 4)]);
  await expect(page.locator('.say')).toContainText('broken.png'); await expect(cards(page)).toHaveCount(2); await expect(page.locator('.cards li.on')).toHaveCount(1); await expect(page.locator('.stage canvas').first()).toBeVisible();
  await page.locator('#file').setInputFiles([1, 2, 3].map(n => ({ name: `bad${n}.png`, mimeType: 'image/png', buffer: Buffer.from('no') }))); await expect(page.locator('.say')).toContainText('bad3.png'); await expect(cards(page)).toHaveCount(2); await expect(page.locator('.cards li.on')).toHaveCount(1); await expect(page.locator('.stage canvas').first()).toBeVisible();
});
test('the sample works without a photo of your own', async ({ page }) => {
  await page.goto('./'); const slider = page.getByRole('slider', { name: /Drag to compare/ }); await slider.focus(); await page.keyboard.press('ArrowRight'); await expect(slider).toHaveValue('51');
  await page.getByRole('button', { name: 'Try the sample' }).click(); await expect(page.locator('.stage canvas').first()).toBeVisible(); await expect(page.getByRole('heading', { level: 1 })).toHaveText('Your photo in near-infrared'); await expect(page.getByRole('button', { name: /Classic infrared/ })).toHaveAttribute('aria-pressed', 'true');
});
test('a broken file on the welcome screen gets a clear message', async ({ page }) => {
  await page.goto('./'); await page.locator('#file').setInputFiles([{ name: 'broken.png', mimeType: 'image/png', buffer: Buffer.from('no') }]); await expect(page.locator('.say')).toContainText('could not be read'); await expect(page.getByRole('button', { name: 'Try the sample' })).toBeVisible();
});
const kept = (p: Page) => p.evaluate(() => ({ local: Object.keys(localStorage).sort(), session: Object.keys(sessionStorage), cookies: document.cookie }));
test('nothing is stored until the visitor agrees or changes a setting', async ({ page }) => {
  await open(page, [photo('private.png')]); await page.waitForTimeout(1200); expect(await kept(page)).toEqual({ local: [], session: [], cookies: '' });
  const y = async (l: ReturnType<Page['locator']>) => (await l.boundingBox())!.y; await page.setViewportSize({ width: 390, height: 844 }); expect(await y(page.locator('.ask'))).toBeGreaterThan(await y(page.getByRole('button', { name: /Night camera/ }))); await page.setViewportSize({ width: 1280, height: 720 }); // on phones the looks come before the question
  await page.getByRole('button', { name: 'No thanks' }).click(); await expect(page.locator('.ask')).toHaveCount(0); expect((await kept(page)).local).toEqual(['nir-history-choice']);
  await page.getByRole('button', { name: /Dreamy film/ }).click(); await page.waitForTimeout(1200); expect((await kept(page)).local).toEqual(['nir-camera', 'nir-history-choice']); await nav(page, 'History'); await expect(page.getByText('History is off')).toBeVisible();
});
test('history starts with a yes, stays after a reload and can be reused and cleared', async ({ page }) => {
  await open(page, [photo('trip.png')]); await page.waitForTimeout(1200); await page.getByRole('button', { name: 'Yes, keep it' }).click(); await page.getByRole('button', { name: /Crisp detail/ }).click(); await expect(page.locator('#nm')).toHaveValue('850'); await page.waitForTimeout(1500);
  await nav(page, 'History'); await expect(page.locator('.stats')).toBeVisible(); await page.reload(); await expect(cards(page)).toHaveCount(1); await expect(page.locator('.cap p')).toContainText('Crisp detail');
  await page.getByRole('button', { name: 'Use these settings' }).click(); await expect(page.getByRole('button', { name: 'Try the sample' })).toBeVisible(); await page.goto('./history');
  await page.getByRole('button', { name: 'Clear history' }).click(); await page.getByRole('dialog').getByRole('button', { name: 'Clear history' }).click(); await expect(cards(page)).toHaveCount(0); await page.reload(); await expect(page.getByText('No photos yet')).toBeVisible();
});
test('every page names the owner and links to the legal pages', async ({ page }) => {
  for (const path of PATHS) { await page.goto(path); const foot = page.locator('footer'); await expect(foot).toContainText(/© 2026(–\d{4})? InfraShow\. All rights reserved\./); await expect(foot.getByRole('link', { name: 'Privacy' })).toBeVisible(); await expect(foot.getByRole('link', { name: 'Terms' })).toBeVisible(); await expect(page.getByRole('heading', { level: 1 })).toHaveCount(1); }
});
test('mobile menu opens, closes and navigates', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 }); await page.goto('./'); const b = page.locator('.burger'); await b.click(); await expect(b).toHaveAttribute('aria-expanded', 'true'); await page.keyboard.press('Escape'); await expect(b).toHaveAttribute('aria-expanded', 'false');
  await b.click(); await nav(page, 'How to use'); await expect(page.getByRole('heading', { level: 1 })).toHaveText('How to use InfraShow'); await expect(b).toHaveAttribute('aria-expanded', 'false');
});
/* What is wrong with the layout right now: sideways scroll, elements past the edge, clipped or tiny text, small targets. */
const faults = (p: Page) => p.evaluate(async () => {
  for (let i = 0; i < 3; i++) await new Promise(requestAnimationFrame); // the chart redraws a frame after a resize
  const W = innerWidth, rem = parseFloat(getComputedStyle(document.documentElement).fontSize), out: string[] = []; if (document.documentElement.scrollWidth > W) out.push(`page is ${document.documentElement.scrollWidth} wide`);
  for (const e of document.querySelectorAll('main *, header *, footer *')) { const r = e.getBoundingClientRect(), text = e.children.length ? '' : (e.textContent ?? '').trim(), name = `${e.tagName} ${text.slice(0, 20)}`; if (!r.width || !r.height || e.closest('.skip, .toc, .scroll, .stage, .burger')) continue;
    if (r.right > W + 1 || r.left < -1) out.push(`outside: ${name}`); if (e.closest('svg, option')) continue;
    if (text && !e.closest('.cap, select') && getComputedStyle(e).display !== 'inline' && e.scrollWidth > e.clientWidth + 1) out.push(`clipped: ${name}`); if (text && parseFloat(getComputedStyle(e).fontSize) < .874 * rem) out.push(`tiny: ${name}`);
    if (e.matches('button, select, .file') && r.height < 43) out.push(`small target: ${name}`); }
  return [...new Set(out)];
});
const SCREENS = [[240, 320], [280, 653], [320, 568], [360, 740], [390, 844], [430, 932], [568, 320], [844, 390], [600, 960], [768, 1024], [820, 1180], [899, 700], [900, 700], [1024, 600], [1280, 720], [1366, 768], [1440, 900], [1920, 1080], [2560, 1440], [3440, 1440], [3840, 2160]];
test('every page fits from folded phones to 4K monitors', async ({ page }) => {
  test.slow(); await open(page, [photo('a.png'), photo('b.png', 320, 480, 2)]); await page.locator('details').evaluateAll(l => l.forEach(d => { (d as HTMLDetailsElement).open = true; }));
  for (const path of PATHS) { if (path !== './') await page.goto(path); await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
    for (const [width, height] of SCREENS) { await page.setViewportSize({ width, height }); expect(await faults(page), `${path} at ${width} x ${height}`).toEqual([]); } }
});
test('text can be doubled in size without breaking the layout', async ({ page }) => {
  test.slow();
  for (const path of PATHS) for (const width of [390, 768, 1366]) { await page.setViewportSize({ width, height: 800 }); await page.goto(path); await page.evaluate(() => { document.documentElement.style.fontSize = '32px'; }); expect((await faults(page)).filter(f => !f.startsWith('small')), `${path} at ${width}`).toEqual([]); }
});
test('the bundled fonts load and are used', async ({ page }) => {
  await page.goto('./behind-the-scenes'); await page.evaluate(() => document.fonts.ready.then(() => 0)); const loaded = await page.evaluate(() => [...document.fonts].filter(f => f.status === 'loaded').map(f => f.family.replace(/["']/g, '')));
  for (const f of ['text', 'maths', 'greek']) expect(loaded).toContain(f);
  expect(await page.locator('h1').evaluate(e => getComputedStyle(e).fontFamily)).toMatch(/^"?text/); expect(await page.locator('.lead').evaluate(e => getComputedStyle(e).fontFamily)).toMatch(/^"?text/);
});
test('visits and loading times are measured from the own address, and nothing is stored', async ({ page }) => {
  const asked: string[] = []; page.on('request', r => { if (r.url().includes('/_vercel/')) asked.push(new URL(r.url()).pathname); });
  const res = await page.goto('./privacy'); test.skip(await page.locator('link[rel=canonical]').count() === 0, 'only built in when the site address is known'); expect(res!.headers()['referrer-policy']).toBe('same-origin');
  await expect.poll(() => [...asked].sort()).toEqual(['/_vercel/insights/script.js', '/_vercel/speed-insights/script.js']);
  await expect(page.getByRole('heading', { name: 'How visits are measured' })).toBeVisible(); expect(await kept(page)).toEqual({ local: [], session: [], cookies: '' });
});
test('the security policy blocks other hosts', async ({ page }) => {
  await page.goto('./'); const blocked = page.evaluate(() => new Promise(ok => { addEventListener('securitypolicyviolation', e => ok(e.effectiveDirective), { once: true }); const i = new Image(); i.src = 'http://127.0.0.2:9/x.png'; setTimeout(() => ok('nothing blocked'), 3000); }));
  expect(await blocked).toBe('img-src');
});
