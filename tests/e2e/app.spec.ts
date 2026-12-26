import { expect, test as base } from '@playwright/test';
import type { Download, Page } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { INDEXED } from '../../lib/site';
import { photo } from './photo';

const PATHS = [...INDEXED.map(p => `.${p.path}`), './history']; // new pages are tested without editing this file

/* Every test also fails on a page error, a console error or a request to another host. */
const test = base.extend<{ clean: void; fresh: boolean }>({ fresh: [false, { option: true }], clean: [async ({ page, baseURL, fresh }, use) => {
  if (!fresh) await page.addInitScript(() => { if (!localStorage.getItem('nir-measure')) localStorage.setItem('nir-measure', 'no'); }); // the consent banner has its own tests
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
const kept = (p: Page) => p.evaluate(() => ({ local: Object.keys(localStorage).filter(k => k !== 'nir-measure').sort(), session: Object.keys(sessionStorage), cookies: document.cookie }));
test('nothing is stored until the visitor agrees or changes a setting', async ({ page }) => {
  await open(page, [photo('private.png')]); await page.waitForTimeout(1200); expect(await kept(page)).toEqual({ local: [], session: [], cookies: '' });
  const y = async (l: ReturnType<Page['locator']>) => (await l.boundingBox())!.y; await page.setViewportSize({ width: 390, height: 844 }); expect(await y(page.locator('.ask'))).toBeGreaterThan(await y(page.getByRole('button', { name: /Night camera/ }))); await page.setViewportSize({ width: 1280, height: 720 }); // on phones the looks come before the question
  await page.getByRole('button', { name: 'No thanks' }).click(); await expect(page.locator('.ask')).toHaveCount(0); expect((await kept(page)).local).toEqual(['nir-history-choice']);
  await page.getByRole('button', { name: /Dreamy film/ }).click(); await page.waitForTimeout(1200); expect((await kept(page)).local).toEqual(['nir-camera', 'nir-history-choice']); await nav(page, 'History'); await expect(page.getByText('History is off')).toBeVisible();
});
test('history starts with a yes, stays after a reload and can be reused and cleared', async ({ page }) => {
  await open(page, [photo('trip.png')]); await page.waitForTimeout(1200); await page.getByRole('button', { name: 'Yes, keep it' }).click(); await page.getByRole('button', { name: /Crisp detail/ }).click(); await expect(page.getByRole('button', { name: /Crisp detail/ })).toHaveAttribute('aria-pressed', 'true'); await page.waitForTimeout(1500);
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
test.describe('consent', () => {
  test.use({ fresh: true });
  const banner = (p: Page) => p.getByRole('region', { name: 'Privacy choices' }), asked = (p: Page) => { const l: string[] = []; p.on('request', r => { if (r.url().includes('/_vercel/')) l.push(new URL(r.url()).pathname); }); return l; };
  const start = async (p: Page, path = './') => { await p.goto(path); test.skip(await p.locator('link[rel=canonical]').count() === 0, 'only built in when the site address is known'); await expect(banner(p)).toBeVisible(); };
  const stored = (p: Page) => p.evaluate(() => ({ local: { ...localStorage }, session: { ...sessionStorage }, cookies: document.cookie }));
  test('nothing is measured or stored before an answer, or after a no', async ({ page }) => {
    const l = asked(page); await start(page); await page.waitForTimeout(800); expect(l).toEqual([]); expect(await stored(page)).toEqual({ local: {}, session: {}, cookies: '' });
    await page.getByRole('button', { name: 'Decline' }).click(); await expect(banner(page)).toHaveCount(0); await page.reload(); await page.waitForTimeout(800); await expect(banner(page)).toHaveCount(0); expect(l).toEqual([]); expect(await stored(page)).toEqual({ local: { 'nir-measure': 'no' }, session: {}, cookies: '' });
  });
  test('a yes loads both scripts from the own address, and can be taken back', async ({ page }) => {
    const l = asked(page); await start(page); await page.getByRole('button', { name: 'Accept' }).click(); await expect.poll(() => [...l].sort()).toEqual(['/_vercel/insights/script.js', '/_vercel/speed-insights/script.js']);
    const filter = () => page.evaluate(() => { const w = window as unknown as Record<string, [string, (e: object) => object | null][]>; return [w.vaq, w.siq].map(q => [...q].find(c => c[0] === 'beforeSend')![1]({ url: 'x' }) !== null); });
    expect(await filter()).toEqual([true, true]); await page.locator('footer').getByRole('button', { name: 'Privacy choices' }).click(); await expect(banner(page)).toBeFocused(); await page.getByRole('button', { name: 'Decline' }).click();
    await expect(page.locator('#privacy-choices')).toBeFocused(); expect(await filter()).toEqual([false, false]); l.length = 0; await page.reload(); await page.waitForTimeout(800); expect(l).toEqual([]);
  });
  test('a browser that sends Global Privacy Control counts as a no', async ({ page }) => {
    await page.addInitScript(() => Object.defineProperty(navigator, 'globalPrivacyControl', { value: true })); const l = asked(page); await page.goto('./'); await page.waitForTimeout(800); await expect(banner(page)).toHaveCount(0); expect(l).toEqual([]);
  });
  test('the banner fits every screen and gives both answers the same weight', async ({ page }) => {
    await start(page); for (const zoom of [100, 200]) for (const [width, height] of [[240, 480], [390, 844], [1366, 768], [2560, 1300]]) { await page.setViewportSize({ width, height }); await page.evaluate(z => { document.documentElement.style.fontSize = `${z}%`; }, zoom);
      expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0); const [a, b] = await page.locator('.consent button').evaluateAll(l => l.map(e => { const s = getComputedStyle(e), r = e.getBoundingClientRect(); return [Math.round(r.width), Math.round(r.height), s.color, s.backgroundColor, s.fontWeight].join(); })); expect(a).toBe(b); }
    await page.evaluate(() => { document.documentElement.style.fontSize = ''; }); await page.setViewportSize({ width: 390, height: 844 }); await page.evaluate(() => scrollTo(0, 1e6)); await page.waitForTimeout(200);
    expect(await page.evaluate(() => document.querySelector('footer')!.getBoundingClientRect().bottom <= document.querySelector('.consent')!.getBoundingClientRect().top + 1)).toBe(true); // the end of the page is not covered
  });
});
test('every answer carries the security headers, and unused doors are closed', async ({ page, request }) => {
  for (const path of ['./', './privacy', './nope', './robots.txt']) { const h = (await request.get(path)).headers(); expect(h['content-security-policy']).toContain("default-src 'none'"); expect(h['content-security-policy']).toContain("frame-ancestors 'none'"); expect(h['x-frame-options']).toBe('DENY'); expect(h['x-content-type-options']).toBe('nosniff'); expect(h['referrer-policy']).toBe('same-origin'); expect(h['strict-transport-security']).toContain('max-age='); expect(h['cross-origin-opener-policy']).toBe('same-origin'); expect(h['permissions-policy']).toContain('camera=()'); expect(h['x-powered-by']).toBeUndefined(); }
  await page.goto('./'); const src = await page.locator('img').first().getAttribute('src'); expect((await request.get(`./_next/image?url=${encodeURIComponent(src!)}&w=1920&q=75`)).status()).toBe(404);
  for (const p of ['./.env', './.git/config', './package.json', './sync.json', './%2e%2e/package.json']) expect((await request.get(p)).status(), p).toBe(404); for (const method of ['POST', 'PUT', 'DELETE']) expect((await request.fetch('./', { method })).status(), method).toBe(405);
  const t = await (await request.get('./.well-known/security.txt')).text(); expect(t).toMatch(/^Contact: https:\/\/github\.com\//); expect(+new Date(/Expires: (.*)/.exec(t)![1])).toBeGreaterThan(Date.now());
});
const expert = async (p: Page) => { await p.getByRole('button', { name: 'Expert', exact: true }).click(); await expect(p.getByRole('tablist')).toBeVisible(); }, tab = (p: Page, name: string) => p.getByRole('tab', { name }).click();
test('Expert offers every setting, and what you set carries over to Simple and back', async ({ page }) => {
  await open(page, [photo('a.png')]); await expect(page.getByRole('tablist')).toHaveCount(0); await expect(page.locator('.bench')).toHaveCount(0); await expert(page); await expect(page.locator('.bench')).toBeVisible();
  const found: string[] = []; await page.locator('#light').selectOption('led850'); for (const t of ['Light', 'Filter', 'Camera', 'Picture']) { await tab(page, t); if (t === 'Filter') await page.locator('#filter').selectOption('band'); found.push(...await page.locator('.dials select, .dials input[type=range]').evaluateAll(l => l.map(e => e.id))); }
  expect(found.sort()).toEqual(['contrast', 'ev', 'falloff', 'filter', 'glow', 'grain', 'light', 'lightLevel', 'nm', 'output', 'read', 'sensor', 'soft', 'vignette', 'width']);
  await tab(page, 'Filter'); await expect(page.locator('#nm')).toHaveValue('850'); await page.getByRole('button', { name: '940 nm' }).click(); await expect(page.locator('#nm-n')).toHaveValue('940'); await expect(page.locator('#start')).toHaveValue('');
  await page.getByRole('button', { name: 'Simple', exact: true }).click(); await expect(page.locator('.own')).toBeVisible(); await page.reload(); await page.getByRole('button', { name: 'Try the sample' }).click(); await expert(page); await tab(page, 'Filter'); await expect(page.locator('#nm-n')).toHaveValue('940');
  await page.reload(); await page.getByRole('button', { name: 'Try the sample' }).click(); await expect(page.getByRole('tablist')).toBeVisible(); await page.getByRole('button', { name: 'Reset everything' }).click(); await expect(page.locator('#start')).toHaveValue('photo'); await page.locator('#start').selectOption('night'); await tab(page, 'Filter'); await expect(page.locator('#nm-n')).toHaveValue('940');
});
test('exact numbers can be typed, are kept within limits and change picture and graphs', async ({ page }) => {
  await open(page, [photo('a.png')]); await expert(page); await tab(page, 'Filter'); const box = page.locator('#nm-n'), centre = page.locator('#f-centre'), before = await centre.textContent();
  await box.fill('873'); await box.press('Enter'); await expect(page.locator('#nm')).toHaveAttribute('aria-valuetext', '873 nm'); await expect(centre).not.toHaveText(before!); await box.fill('99999'); await box.press('Enter'); await expect(box).toHaveValue('1000'); await box.fill('abc'); await box.blur(); await expect(box).toHaveValue('1000'); await box.fill('800'); await box.press('Escape'); await expect(box).toHaveValue('1000');
  await box.press('ArrowDown'); await expect(box).toHaveValue('995'); await box.press('Shift+ArrowDown'); await expect(box).toHaveValue('970'); const dark = page.locator('#f-dark'); await expect(dark).toContainText('%'); await tab(page, 'Picture'); await page.locator('#ev-n').fill('−1,5'); await page.locator('#ev-n').press('Enter'); await expect(page.locator('#ev-n')).toHaveValue('-1.5');
  const spread = page.locator('.spread path'), was = await spread.getAttribute('d'); await page.locator('#ev-n').fill('2'); await page.locator('#ev-n').press('Enter'); await expect(spread).not.toHaveAttribute('d', was!);
  await page.getByRole('tab', { name: 'Picture' }).focus(); await page.keyboard.press('ArrowRight'); await expect(page.getByRole('tab', { name: 'Light' })).toBeFocused(); await expect(page.getByRole('tab', { name: 'Light' })).toHaveAttribute('aria-selected', 'true');
});
test('Expert fits every screen, and the photo stays in sight on phones', async ({ page }) => {
  test.slow(); await open(page, [photo('a.png')]); await expert(page);
  for (const zoom of [100, 200]) { await page.evaluate(z => { document.documentElement.style.fontSize = z === 100 ? '' : `${z}%`; }, zoom); for (const width of [240, 320, 390, 768, 1024, 1366, 2560]) { await page.setViewportSize({ width, height: 844 }); for (const t of ['Light', 'Filter', 'Camera', 'Picture']) { await page.getByRole('tab', { name: t }).evaluate(e => (e as HTMLElement).click()); expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth), `${t} ${width} ${zoom}`).toBeLessThanOrEqual(0); } } }
  await page.evaluate(() => { document.documentElement.style.fontSize = ''; }); await page.setViewportSize({ width: 390, height: 844 }); await tab(page, 'Camera'); await page.locator('#vignette').scrollIntoViewIfNeeded(); const s = (await page.locator('.stage').boundingBox())!, v = (await page.locator('#vignette').boundingBox())!; expect(s.y).toBeGreaterThanOrEqual(0); expect(s.y + s.height).toBeLessThan(v.y);
});
test('hostile file names, files and stored data do nothing', async ({ page }) => {
  const evil = '<img src=x onerror=window.hacked=1>"\'><script>window.hacked=1</script>'; await open(page, [photo(`${evil}.png`), photo('fine.png')]); await expect(cards(page)).toHaveCount(2);
  const svg = { name: 'code.svg', mimeType: 'image/svg+xml', buffer: Buffer.from('<svg xmlns="http://www.w3.org/2000/svg" width="9" height="9" onload="window.hacked=1"><script>window.hacked=1</script></svg>') }; await page.locator('#file').setInputFiles([svg]); await expect(page.locator('.say')).toContainText('not photos'); await expect(cards(page)).toHaveCount(2);
  const wait = page.waitForEvent('download'); await page.getByRole('button', { name: 'Save this photo' }).click(); expect((await wait).suggestedFilename()).not.toMatch(/[<>"'/\\]/);
  await page.evaluate(n => { const pic = 'data:image/jpeg;base64,AA', e = { id: 'a', name: n, at: 1, w: 1, h: 1, saved: 0, before: pic, after: pic, params: { nm: 1e12, light: n } }; localStorage.setItem('nir-history-choice', 'yes'); localStorage.setItem('nir-history', JSON.stringify([e, { ...e, id: 'b', before: 'data:image/svg+xml,<svg onload=window.hacked=1>' }, { ...e, id: 'c', after: 'javascript:window.hacked=1' }, null, 5])); localStorage.setItem('nir-usage', JSON.stringify({ presets: { [n]: 9 } })); localStorage.setItem('nir-camera', '{"nm":1e300,"grain":-1e300,"__proto__":{"x":1}}'); }, evil);
  await page.goto('./history'); await expect(cards(page)).toHaveCount(1); await expect(page.locator('.cap p')).toContainText('1000 nm'); await page.goto('./'); await page.getByRole('button', { name: 'Try the sample' }).click(); await expect(page.locator('.stage canvas').first()).toBeVisible(); expect(await page.evaluate(() => 'hacked' in window)).toBe(false);
});
test('the security policy blocks other hosts', async ({ page }) => {
  await page.goto('./'); const blocked = page.evaluate(() => new Promise(ok => { addEventListener('securitypolicyviolation', e => ok(e.effectiveDirective), { once: true }); const i = new Image(); i.src = 'http://127.0.0.2:9/x.png'; setTimeout(() => ok('nothing blocked'), 3000); }));
  expect(await blocked).toBe('img-src');
});
