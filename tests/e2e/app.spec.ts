import { expect, test as base } from '@playwright/test';
import type { Download, Page } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { photo } from './photo';

/* Every test also fails on a page error, a console error or a request to another host. */
const test = base.extend<{ clean: void }>({ clean: [async ({ page, baseURL }, use) => {
  const seen: string[] = [], host = new URL(baseURL!).host;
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
  const before = await outputs(page).nth(2).getAttribute('src'); await page.getByRole('button', { name: /Night security/ }).click(); await expect.poll(() => outputs(page).nth(2).getAttribute('src')).not.toBe(before);
  const wait = page.waitForEvent('download'); await page.getByRole('button', { name: 'Download all 3 as ZIP' }).click(); const d = await wait, b = await bytes(d); expect(d.suggestedFilename()).toMatch(/^NIR photos \d{4}-\d\d-\d\d\.zip$/);
  expect(b.readUInt32LE(0)).toBe(0x04034b50); expect(b.readUInt16LE(b.length - 12)).toBe(4); for (const n of ['a NIR 940nm.png', 'a NIR 940nm (2).png', 'b NIR 940nm.png', 'settings.json']) expect(b.includes(n)).toBe(true);
});
test('views, material edits and undo', async ({ page }) => {
  await open(page, [photo('a.png')]); const views = page.getByRole('group', { name: 'View' });
  for (const v of ['Side by side', 'Output only', 'Slider', 'Materials']) { await views.getByRole('button', { name: v }).click(); await expect(views.getByRole('button', { name: v })).toHaveAttribute('aria-pressed', 'true'); }
  const metal = page.locator('.chips button', { hasText: 'Metal' }); await metal.click(); await page.locator('.stage').scrollIntoViewIfNeeded(); const r = (await page.locator('.stage').boundingBox())!;
  await page.mouse.move(r.x + r.width * .3, r.y + r.height * .3); await page.mouse.down(); await page.mouse.move(r.x + r.width * .7, r.y + r.height * .3, { steps: 6 }); await page.mouse.up(); await expect(metal.locator('small')).toBeVisible();
  await nav(page, 'History'); await expect(page.locator('.stats')).toBeVisible(); await nav(page, 'Simulator'); await views.getByRole('button', { name: 'Materials' }).click(); await expect(metal.locator('small')).toBeVisible();
  await page.getByRole('button', { name: 'Reset to automatic' }).click(); await expect(metal.locator('small')).toHaveCount(0); await page.getByRole('button', { name: 'Undo' }).click(); await expect(metal.locator('small')).toBeVisible();
});
test('a file that is not an image is reported, the rest still work', async ({ page }) => {
  await open(page, [photo('good.png')]); await page.locator('#file').setInputFiles([{ name: 'broken.png', mimeType: 'image/png', buffer: Buffer.from('no') }, photo('good2.png', 300, 200, 4)]);
  await expect(page.locator('.say')).toContainText('broken.png'); await expect(cards(page)).toHaveCount(2);
});
test('history stays after a reload, settings can be reused, and it can be cleared', async ({ page }) => {
  await open(page, [photo('trip.png')]); await page.getByRole('button', { name: /Machine vision/ }).click(); await expect(page.locator('#nm')).toHaveValue('850'); await page.waitForTimeout(1500);
  await nav(page, 'History'); await expect(page.locator('.stats')).toBeVisible(); await page.reload(); await expect(cards(page)).toHaveCount(1); await expect(page.locator('.cap p')).toContainText('Machine vision');
  await page.getByRole('button', { name: 'Use these settings' }).click(); await expect(page.locator('#nm')).toHaveValue('850'); await nav(page, 'History');
  await page.getByRole('button', { name: 'Clear history' }).click(); await page.getByRole('dialog').getByRole('button', { name: 'Clear history' }).click(); await expect(cards(page)).toHaveCount(0); await page.reload(); await expect(page.getByText('No photos yet')).toBeVisible();
});
test('mobile menu opens, closes and navigates', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 }); await page.goto('./'); const b = page.locator('.burger'); await b.click(); await expect(b).toHaveAttribute('aria-expanded', 'true'); await page.keyboard.press('Escape'); await expect(b).toHaveAttribute('aria-expanded', 'false');
  await b.click(); await nav(page, 'Behind the scenes'); await expect(page.getByRole('heading', { level: 1 })).toHaveText('Behind the scenes'); await expect(b).toHaveAttribute('aria-expanded', 'false');
});
test('nothing is cut off from small phones to large monitors', async ({ page }) => {
  await open(page, [photo('a.png'), photo('b.png', 320, 480, 2)]);
  for (const path of ['./', './history', './behind-the-scenes']) { if (path !== './') await page.goto(path); await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
    for (const [width, height] of [[320, 568], [390, 844], [844, 390], [768, 1024], [1024, 768], [1366, 768], [1920, 1080], [2560, 1440]]) { await page.setViewportSize({ width, height }); expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth), `${path} at ${width}`).toBeLessThanOrEqual(0); } }
});
test('the security policy blocks other hosts', async ({ page }) => {
  await page.goto('./'); const blocked = page.evaluate(() => new Promise(ok => { addEventListener('securitypolicyviolation', e => ok(e.effectiveDirective), { once: true }); const i = new Image(); i.src = 'http://127.0.0.2:9/x.png'; setTimeout(() => ok('nothing blocked'), 3000); }));
  expect(await blocked).toBe('img-src');
});
