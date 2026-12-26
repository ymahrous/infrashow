/* Retakes every picture that shows the app, from the app itself: npm run build && npm run images && npm run build
   Writes app/images, the share image, the icons and docs/spectrum.png. */
import { chromium } from '@playwright/test';
import { spawn } from 'node:child_process';
import { readFileSync, writeFileSync } from 'node:fs';

const port = 4199, url = `http://127.0.0.1:${port}/`, server = spawn(process.execPath, ['node_modules/next/dist/bin/next', 'start', '-p', `${port}`, '-H', '127.0.0.1'], { stdio: 'ignore' });
const browser = await chromium.launch();
try {
  await new Promise(r => setTimeout(r, 2500));
  const page = await browser.newPage({ viewport: { width: 1180, height: 760 }, deviceScaleFactor: 1.4, colorScheme: 'light' }), shot = (name, o = {}) => page.screenshot({ path: `app/images/guide-${name}.jpg`, type: 'jpeg', quality: 82, ...o });
  await page.goto(url); await page.waitForTimeout(800); await shot('open');
  await page.getByRole('button', { name: 'Try the sample' }).click(); await page.locator('.stage canvas').first().waitFor(); await page.getByRole('button', { name: 'No thanks' }).click(); await page.waitForTimeout(2000);
  await page.getByText('Saving options').click(); await page.locator('#x-format').selectOption('jpeg'); await page.locator('#x-size').selectOption('1600');
  const wait = page.waitForEvent('download'); await page.getByRole('button', { name: 'Save photo' }).click(); await (await wait).saveAs('app/images/sample-infrared.jpg'); await page.waitForTimeout(600);
  await page.locator('.panel details').last().scrollIntoViewIfNeeded(); await shot('save'); await page.getByText('Saving options').click();
  await page.evaluate(() => scrollTo(0, 0)); await page.waitForTimeout(300); await shot('looks');
  await page.getByRole('button', { name: 'Fix areas' }).click(); await page.locator('.paint').scrollIntoViewIfNeeded(); await page.evaluate(() => scrollTo(0, 330)); await page.waitForTimeout(400); await shot('fix');
  await page.getByRole('button', { name: 'Compare' }).click(); await page.getByRole('button', { name: 'Expert', exact: true }).click(); await page.getByRole('tab', { name: 'Filter' }).click(); await page.evaluate(() => scrollTo(0, 0)); await page.waitForTimeout(600); await shot('expert');
  await page.setViewportSize({ width: 1200, height: 900 }); await page.goto(`${url}behind-the-scenes`); await page.waitForTimeout(700);
  const colours = await page.locator('.tiles li').evaluateAll(l => l.map(x => ({ name: x.querySelector('span').textContent, pair: [...x.querySelectorAll('i')].map(i => i.style.background) })));
  await page.addStyleTag({ content: '.explore{padding:28px;background:#faf6f8}' }); await page.locator('.explore').screenshot({ path: 'docs/spectrum.png' });

  const font = f => `url(data:font/woff2;base64,${readFileSync(`app/fonts/${f}`).toString('base64')})`, small = await browser.newPage({ viewport: { width: 1200, height: 630 } });
  await small.setContent(`<style>@font-face{font-family:A;font-weight:100 900;src:${font('hanken-grotesk-latin-wght-normal.woff2')}}*{margin:0;box-sizing:border-box}body{width:1200px;height:630px;background:#a3195b;color:#fff;font-family:A;padding:64px 70px;position:relative}h1{font:650 104px/1.05 A;letter-spacing:-.03em}p{font-size:40px;margin-top:16px;font-weight:500}section{position:absolute;left:70px;right:70px;bottom:64px;display:grid;grid-template-columns:repeat(6,1fr);gap:16px}section div div{height:160px;display:grid;grid-template-columns:1fr 1fr;border-radius:14px;overflow:hidden}span{display:block;margin-top:12px;font-size:23px;font-weight:600}</style>
    <h1>InfraShow</h1><p>See your photos past visible red</p><section>${colours.map(c => `<div><div>${c.pair.map(b => `<i style="background:${b}"></i>`).join('')}</div><span>${c.name.replace('dyed ', '')}</span></div>`).join('')}</section>`);
  await small.evaluate(() => document.fonts.ready.then(() => 0)); await small.waitForTimeout(300); await small.screenshot({ path: 'public/og.png' });
  const icon = async (size, full, file) => { await small.setViewportSize({ width: size, height: size }); await small.setContent(`<body style="margin:0"><svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32" style="display:block;width:${size}px"><rect width="32" height="32" rx="${full ? 0 : 7}" fill="#a3195b"/><g transform="translate(16 16) scale(${full ? .8 : 1}) translate(-16 -16)"><circle cx="16" cy="16" r="9" fill="#fff"/><path d="M16 7a9 9 0 0 1 0 18z" fill="#24141d"/></g></svg>`); const png = await small.screenshot({ omitBackground: true }); if (file) writeFileSync(file, png); return png; };
  await icon(192, false, 'public/icon-192.png'); await icon(512, false, 'public/icon-512.png'); await icon(512, true, 'public/icon-maskable.png'); await icon(180, true, 'app/apple-icon.png');
  const sizes = [16, 32, 48], pngs = []; for (const s of sizes) pngs.push(await icon(s, false)); // an .ico file is a short index followed by the PNGs
  const head = Buffer.alloc(6 + 16 * sizes.length); head.writeUInt16LE(1, 2); head.writeUInt16LE(sizes.length, 4); let at = head.length;
  sizes.forEach((s, i) => { const o = 6 + 16 * i; head[o] = head[o + 1] = s; head.writeUInt16LE(1, o + 4); head.writeUInt16LE(32, o + 6); head.writeUInt32LE(pngs[i].length, o + 8); head.writeUInt32LE(at, o + 12); at += pngs[i].length; });
  writeFileSync('app/favicon.ico', Buffer.concat([head, ...pngs])); console.log('Pictures retaken. Build the site again to use them.');
} finally { await browser.close(); server.kill(); }
