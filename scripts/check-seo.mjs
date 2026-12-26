/* Reads the built site in out/ the way a crawler without JavaScript would, and fails on SEO mistakes. */
import { existsSync, readFileSync, readdirSync } from 'node:fs';

const base = (process.env.SITE_BASE_PATH ?? '').replace(/\/+$/, ''), origin = (process.env.SITE_URL ?? '').replace(/\/+$/, ''), root = origin + base, bad = [], note = (f, m) => bad.push(`${f}: ${m}`);
const text = s => s.replace(/<!--.*?-->/gs, '').replace(/<[^>]+>/g, ' ').replace(/&#x27;|&#39;/g, "'").replace(/&quot;/g, '"').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&').replace(/\s+/g, ' ').trim();
const attr = (tag, a) => { const m = new RegExp(`\\s${a}="([^"]*)"`, 'i').exec(tag); return m && text(m[1]); };
const files = readdirSync('out').filter(f => f.endsWith('.html') && !f.startsWith('_') && f !== '404.html'), html = Object.fromEntries(files.map(f => [f, readFileSync(`out/${f}`, 'utf8')])), seen = { title: {}, description: {} }, indexed = [];
const ids = Object.fromEntries(files.map(f => [f, new Set([...html[f].matchAll(/\sid="([^"]+)"/g)].map(m => m[1]))]));

for (const f of files) { const h = html[f], tags = [...h.matchAll(/<(?:meta|link)\b[^>]*>/g)].map(m => m[0]), meta = n => { const t = tags.find(x => attr(x, 'name') === n || attr(x, 'property') === n); return t && attr(t, 'content'); };
  if (!/<html[^>]*\slang="en-GB"/.test(h)) note(f, 'no language'); const h1 = [...h.matchAll(/<h1\b/g)].length; if (h1 !== 1) note(f, `${h1} main headings`);
  let last = 1; for (const m of h.matchAll(/<h([1-6])\b/g)) { if (+m[1] > last + 1) note(f, `heading level jumps from ${last} to ${m[1]}`); last = +m[1]; }
  for (const m of h.matchAll(/<img\b[^>]*>/g)) if (attr(m[0], 'alt') === null) note(f, 'image without alt text');
  for (const m of h.matchAll(/<a\b[^>]*\shref="([^"]*)"/g)) { const href = m[1]; if (/^https?:/.test(href) || (process.env.CONTACT_EMAIL && href === `mailto:${process.env.CONTACT_EMAIL}`)) continue; const [p, hash] = href.split('#'); if (p && p !== base && !p.startsWith(`${base}/`)) { note(f, `link outside the site folder: ${href}`); continue; }
    const to = p ? `${p.slice(base.length).replace(/^\/|\/$/g, '') || 'index'}.html` : f; if (!existsSync(`out/${to}`)) note(f, `broken link ${href}`); else if (hash && !ids[to]?.has(hash)) note(f, `no #${hash} on ${to}`); }
  for (const p of ['privacy', 'terms']) if (!h.includes(`href="${base}/${p}"`)) note(f, `no link to the ${p} page`); if (!/All rights reserved/.test(h)) note(f, 'no copyright line');
  if (/noindex/.test(meta('robots') ?? '')) continue; indexed.push(f);
  const title = text(/<title>(.*?)<\/title>/s.exec(h)?.[1] ?? ''), description = meta('description') ?? '';
  if (title.length < 30 || title.length > 65) note(f, `title has ${title.length} characters`); if (description.length < 110 || description.length > 160) note(f, `description has ${description.length} characters`);
  for (const [k, v] of Object.entries({ title, description })) { if (seen[k][v]) note(f, `same ${k} as ${seen[k][v]}`); seen[k][v] = f; }
  const words = text(h.replace(/<(script|style|nav|footer)\b.*?<\/\1>/gs, '')).split(' ').length; if (words < 150) note(f, `only ${words} words without JavaScript`);
  if (!meta('og:title') || !meta('og:description') || meta('twitter:card') !== 'summary_large_image') note(f, 'incomplete link preview');
  const data = [...h.matchAll(/<script type="application\/ld\+json">(.*?)<\/script>/gs)].map(m => JSON.parse(m[1])); if (data.length !== 1) note(f, `${data.length} structured data blocks`);
  const visible = text(h.replace(/<script\b.*?<\/script>/gs, '')); for (const x of data.flatMap(d => d['@graph'])) for (const q of x.mainEntity ?? []) if (!visible.includes(q.name) || !visible.includes(q.acceptedAnswer.text)) note(f, `structured answer is not on the page: ${q.name}`);
  if (origin) { const path = f === 'index.html' ? '/' : `/${f.slice(0, -5)}`, link = tags.find(x => attr(x, 'rel') === 'canonical'), canonical = link && attr(link, 'href'); if (canonical?.replace(/\/$/, '') !== (root + path).replace(/\/$/, '')) note(f, `canonical is ${canonical}`); if (meta('og:image') !== `${root}/og.png`) note(f, `preview image is ${meta('og:image')}`);
    if (!readFileSync('out/sitemap.xml', 'utf8').includes(`<loc>${root}${path}</loc>`)) note(f, 'missing from the sitemap'); } }
if (process.env.CONTACT_EMAIL && !html['privacy.html']?.includes(`href="mailto:${process.env.CONTACT_EMAIL}"`)) note('privacy.html', 'no contact address');
if (indexed.includes('history.html')) note('history.html', 'should be noindex'); if (/Disallow: \/\s*$/m.test(readFileSync('out/robots.txt', 'utf8'))) note('robots.txt', 'blocks the whole site');
if (origin && (readFileSync('out/sitemap.xml', 'utf8').match(/<loc>/g) ?? []).length !== indexed.length) note('sitemap.xml', 'lists the wrong pages');
if (bad.length) { console.error(bad.join('\n')); process.exit(1); }
console.log(`SEO: ${indexed.length} indexed pages checked${origin ? '' : ' (no SITE_URL, so canonical links and sitemap were skipped)'}.`);
