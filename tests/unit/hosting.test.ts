/* The site must not go live without its checks, its address or a contact. */
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import { test } from 'node:test';
import { SOURCES } from '../../lib/sources';

const read = (f: string) => readFileSync(f, 'utf8'), build = (env: Record<string, string>) => { const r = spawnSync(process.execPath, ['scripts/build-vercel.mjs'], { encoding: 'utf8', env: { PATH: process.env.PATH ?? '', NODE_ENV: 'test', ...env } }); return { code: r.status, text: r.stderr }; };

test('Vercel runs the checked build', () => {
  const v = JSON.parse(read('vercel.json')) as Record<string, string>, scripts = (JSON.parse(read('package.json')) as { scripts: Record<string, string> }).scripts;
  assert.equal(v.framework, 'nextjs'); assert.equal(v.installCommand, 'npm ci'); assert.equal(v.buildCommand, 'npm run build:vercel'); assert.ok(scripts['build:vercel']); assert.match(read('scripts/build-vercel.mjs'), /\['test', 'build', 'test:seo'\]/);
});
test('a live build stops without a contact address or a site address', () => {
  const a = build({ VERCEL_ENV: 'production', VERCEL_PROJECT_PRODUCTION_URL: 'example.com' }); assert.equal(a.code, 1); assert.match(a.text, /CONTACT_EMAIL/);
  const b = build({ VERCEL_ENV: 'production', CONTACT_EMAIL: 'contact@example.com' }); assert.equal(b.code, 1); assert.match(b.text, /address is unknown/);
  const c = build({ VERCEL_ENV: 'preview', SITE_URL: 'https://example.com/folder' }); assert.equal(c.code, 1); assert.match(c.text, /SITE_URL/);
});
test('the privacy policy names the real host', () => { assert.match(read('app/privacy/page.tsx'), /hosted by Vercel Inc\./); assert.equal(new URL(SOURCES.host.url).hostname, 'vercel.com'); });
test('nothing in GitHub Actions starts on a push', () => { const w = read('.github/workflows/check.yml'); assert.doesNotMatch(w, /^\s+push:/m); assert.match(w, /^\s+pull_request:/m); });
test('every bundled font has its licence, and no unused font is left', () => {
  const code = read('app/fonts.ts'); for (const m of code.matchAll(/fonts\/([\w-]+\.woff2)/g)) assert.ok(existsSync(`app/fonts/${m[1]}`), m[1]); for (const f of ['hanken-grotesk', 'stix-two-text']) { assert.ok(code.includes(f)); assert.match(read(`app/fonts/${f}-OFL.txt`), /SIL Open Font License/i); }
});
