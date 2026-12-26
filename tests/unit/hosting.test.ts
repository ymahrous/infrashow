/* The site must not go live without its checks, its address or a way to reach the owner. */
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { test } from 'node:test';
import { ISSUES, SOURCES } from '../../lib/sources';

const read = (f: string) => readFileSync(f, 'utf8'), build = (env: Record<string, string>) => { const r = spawnSync(process.execPath, ['scripts/build-vercel.mjs'], { encoding: 'utf8', env: { PATH: process.env.PATH ?? '', NODE_ENV: 'test', ...env } }); return { code: r.status, text: r.stderr }; };

test('Vercel runs the checked build', () => {
  const v = JSON.parse(read('vercel.json')) as Record<string, string>, scripts = (JSON.parse(read('package.json')) as { scripts: Record<string, string> }).scripts;
  assert.equal(v.framework, 'nextjs'); assert.equal(v.installCommand, 'npm ci'); assert.equal(v.buildCommand, 'npm run build:vercel'); assert.ok(scripts['build:vercel']); assert.match(read('scripts/build-vercel.mjs'), /\['test', 'build', 'test:seo'\]/);
});
test('the search check reads pages by address, because file names in the build folder differ on Vercel', () => { const s = read('scripts/check-seo.mjs'); assert.doesNotMatch(s, /['"`]\.next/); assert.match(s, /'start', '-p'/); });
test('a live build stops when the site address is unknown', () => { const r = build({ VERCEL_ENV: 'production' }); assert.equal(r.code, 1); assert.match(r.text, /address is unknown/); });
test('nothing has to be configured: only variables that the tools set themselves are read', () => {
  const files = [...['app', 'components', 'lib', 'scripts', 'tests'].flatMap(d => (readdirSync(d, { recursive: true }) as string[]).map(f => `${d}/${f}`)), 'next.config.ts', 'playwright.config.ts'].filter(f => /\.(tsx?|mjs)$/.test(f));
  const used = new Set(files.flatMap(f => [...read(f).matchAll(/process\.env\.([A-Z_]+)/g)].map(m => m[1]))); assert.deepEqual([...used].sort(), ['CI', 'NODE_ENV', 'PATH', 'VERCEL_ENV', 'VERCEL_PROJECT_PRODUCTION_URL']);
});
test('people can reach the owner through GitHub issues, and are told that these are public', () => {
  assert.equal(ISSUES, 'https://github.com/ymahrous/infrashow/issues'); assert.equal((JSON.parse(read('package.json')) as { bugs: string }).bugs, ISSUES);
  for (const p of ['about', 'faq', 'privacy', 'terms']) { const t = read(`app/${p}/page.tsx`); assert.ok(t.includes('href={ISSUES}'), p); assert.ok(!t.includes('mailto:'), p); } for (const p of ['privacy', 'terms']) assert.match(read(`app/${p}/page.tsx`), /Issues are public/); assert.match(read('app/privacy/page.tsx'), /leave out personal details/);
});
test('the privacy policy names the real host', () => { assert.match(read('app/privacy/page.tsx'), /hosted by Vercel Inc\./); assert.equal(new URL(SOURCES.host.url).hostname, 'vercel.com'); });
test('picture resizing is closed in Next.js, and limited to one size on Vercel', () => { const c = read('next.config.ts'); assert.match(c, /unoptimized: true/); assert.match(c, /localPatterns: \[\{ pathname: '\/no-picture-may-be-resized', search: '' \}\], remotePatterns: \[\], deviceSizes: \[640\], imageSizes: \[\], qualities: \[75\], minimumCacheTTL: 31536000/); });
test('nothing in GitHub Actions starts on a push', () => { const w = read('.github/workflows/check.yml'); assert.doesNotMatch(w, /^\s+push:/m); assert.match(w, /^\s+pull_request:/m); });
test('every bundled font has its licence, and no unused font is left', () => {
  const code = read('app/fonts.ts'); for (const m of code.matchAll(/fonts\/([\w-]+\.woff2)/g)) assert.ok(existsSync(`app/fonts/${m[1]}`), m[1]); for (const f of ['hanken-grotesk', 'stix-two-text']) { assert.ok(code.includes(f)); assert.match(read(`app/fonts/${f}-OFL.txt`), /SIL Open Font License/i); }
});
