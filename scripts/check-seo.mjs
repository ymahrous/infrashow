/* Starts the site that `npm run build` made, reads every page the way a crawler without JavaScript would, and fails on SEO mistakes.
   It asks for pages by address, because the files inside the build folder have other names on Vercel than elsewhere. */
import { spawn } from 'node:child_process';
import { existsSync, readFileSync, readdirSync } from 'node:fs';

const host = process.env.VERCEL_PROJECT_PRODUCTION_URL, origin = host ? `https://${host}` : '', bad = [], note = (f, m) => bad.push(`${f}: ${m}`);
const text = s => s.replace(/<!--.*?-->/gs, '').replace(/<[^>]+>/g, ' ').replace(/&#x27;|&#39;/g, "'").replace(/&quot;/g, '"').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&').replace(/\s+/g, ' ').trim();
const attr = (tag, a) => { const m = new RegExp(`\\s${a}="([^"]*)"`, 'i').exec(tag); return m && text(m[1]); };
const routes = readdirSync('app', { recursive: true }).map(f => f.replaceAll('\\', '/')).filter(f => /(^|\/)page\.tsx$/.test(f)).map(f => f.replace(/\/?page\.tsx$/, '')).sort(), extras = ['.well-known/security.txt', 'llms.txt', 'manifest.webmanifest', 'robots.txt', 'sitemap.xml'];
const site = 'http://127.0.0.1:4198/', server = spawn(process.execPath, ['node_modules/next/dist/bin/next', 'start', '-p', '4198', '-H', '127.0.0.1'], { stdio: ['ignore', 'ignore', 'inherit'] }), got = {};
try {
  for (let i = 0; ; i++) { if (server.exitCode !== null) throw new Error('The built site did not start. Run npm run build first.'); if (await fetch(site).then(r => r.ok, () => false)) break; if (i > 120) throw new Error('The built site did not answer.'); await new Promise(r => setTimeout(r, 250)); }
  for (const r of [...routes, ...extras]) { const res = await fetch(site + r); if (res.ok) got[r] = await res.text(); else note(r || 'index', `answers with ${res.status}`); }
} catch (e) { console.error(e.message); process.exitCode = 1; } finally { server.kill(); }
if (process.exitCode) process.exit();
const html = Object.fromEntries(routes.filter(r => r in got).map(r => [`${r || 'index'}.html`, got[r]])), files = Object.keys(html), seen = { title: {}, description: {} }, indexed = [];
const MONTH = /^Last updated (January|February|March|April|May|June|July|August|September|October|November|December) \d{4}\b/;
const made = f => got[f] ?? '';
const ids = Object.fromEntries(files.map(f => [f, new Set([...html[f].matchAll(/\sid="([^"]+)"/g)].map(m => m[1]))]));

for (const f of files) { const h = html[f], tags = [...h.matchAll(/<(?:meta|link)\b[^>]*>/g)].map(m => m[0]), meta = n => { const t = tags.find(x => attr(x, 'name') === n || attr(x, 'property') === n); return t && attr(t, 'content'); };
  if (!/<html[^>]*\slang="en-GB"/.test(h)) note(f, 'no language'); const h1 = [...h.matchAll(/<h1\b/g)].length; if (h1 !== 1) note(f, `${h1} main headings`);
  let last = 1; for (const m of h.matchAll(/<h([1-6])\b/g)) { if (+m[1] > last + 1) note(f, `heading level jumps from ${last} to ${m[1]}`); last = +m[1]; }
  for (const m of h.matchAll(/<img\b[^>]*>/g)) if (attr(m[0], 'alt') === null) note(f, 'image without alt text');
  for (const m of h.matchAll(/<a\b[^>]*\shref="([^"]*)"/g)) { const href = m[1]; if (/^https?:/.test(href)) continue; const [p, hash] = href.split('#'); if (p && !p.startsWith('/')) { note(f, `unexpected link: ${href}`); continue; }
    const to = p ? `${p.replace(/^\/|\/$/g, '') || 'index'}.html` : f; if (!html[to]) note(f, `broken link ${href}`); else if (hash && !ids[to]?.has(hash)) note(f, `no #${hash} on ${to}`); }
  for (const p of ['privacy', 'terms']) if (!h.includes(`href="/${p}"`)) note(f, `no link to the ${p} page`); if (!/All rights reserved/.test(h)) note(f, 'no copyright line');
  const dated = /Last updated.{0,24}/.exec(text(h.replace(/<script\b.*?<\/script>/gs, ''))); if (dated && !MONTH.test(dated[0])) note(f, `shows more than month and year: ${dated[0]}`);
  if (/noindex/.test(meta('robots') ?? '')) continue; indexed.push(f);
  const title = text(/<title>(.*?)<\/title>/s.exec(h)?.[1] ?? ''), description = meta('description') ?? '';
  if (title.length < 30 || title.length > 65) note(f, `title has ${title.length} characters`); if (description.length < 110 || description.length > 160) note(f, `description has ${description.length} characters`);
  for (const [k, v] of Object.entries({ title, description })) { if (seen[k][v]) note(f, `same ${k} as ${seen[k][v]}`); seen[k][v] = f; }
  const words = text(h.replace(/<(script|style|nav|footer)\b.*?<\/\1>/gs, '')).split(' ').length; if (words < 150) note(f, `only ${words} words without JavaScript`);
  if (!meta('og:title') || !meta('og:description') || meta('twitter:card') !== 'summary_large_image') note(f, 'incomplete link preview');
  const data = [...h.matchAll(/<script type="application\/ld\+json">(.*?)<\/script>/gs)].map(m => JSON.parse(m[1])); if (data.length !== 1) note(f, `${data.length} structured data blocks`);
  const visible = text(h.replace(/<script\b.*?<\/script>/gs, '')); for (const x of data.flatMap(d => d['@graph'])) for (const q of x.mainEntity ?? []) if (!visible.includes(q.name) || !visible.includes(q.acceptedAnswer.text)) note(f, `structured answer is not on the page: ${q.name}`);
  if (origin) { const path = f === 'index.html' ? '/' : `/${f.slice(0, -5)}`, link = tags.find(x => attr(x, 'rel') === 'canonical'), canonical = link && attr(link, 'href'); if (canonical?.replace(/\/$/, '') !== (origin + path).replace(/\/$/, '')) note(f, `canonical is ${canonical}`); if (meta('og:image') !== `${origin}/og.png`) note(f, `preview image is ${meta('og:image')}`);
    if (!made('sitemap.xml').includes(`<loc>${origin}${path}</loc>`)) note(f, 'missing from the sitemap'); } }
const issues = /ISSUES = '([^']+)'/.exec(readFileSync('lib/sources.ts', 'utf8'))[1]; for (const f of ['about.html', 'faq.html', 'privacy.html', 'terms.html']) if (!html[f]?.includes(`href="${issues}"`)) note(f, 'no link to GitHub issues'); if (!made('llms.txt').includes(issues)) note('llms.txt', 'no link to GitHub issues');
if (!MONTH.test(/Last updated.*/.exec(made('llms.txt'))?.[0] ?? '')) note('llms.txt', 'does not show the month and year of the last update'); if (!existsSync('public/og.png')) note('og.png', 'missing');
if (indexed.includes('history.html')) note('history.html', 'should be noindex'); if (/Disallow: \/\s*$/m.test(made('robots.txt'))) note('robots.txt', 'blocks the whole site');
if (origin && (made('sitemap.xml').match(/<loc>/g) ?? []).length !== indexed.length) note('sitemap.xml', 'lists the wrong pages');
if (bad.length) { console.error(bad.join('\n')); process.exit(1); }
console.log(`SEO: ${indexed.length} indexed pages checked${origin ? '' : ' (site address unknown, so canonical links and the sitemap were skipped)'}.`);
