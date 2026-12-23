/* Builds the static site into out/. SITE_BASE_PATH is the folder it will live in, such as /my-repo. */
import { spawnSync } from 'node:child_process';
import { existsSync, readFileSync, rmSync, writeFileSync } from 'node:fs';

const base = (process.env.SITE_BASE_PATH ?? '').replace(/\/+$/, '');
if (base && !/^(\/[\w.-]+)+$/.test(base)) { console.error(`SITE_BASE_PATH must look like /my-repo, not "${base}"`); process.exit(1); }
for (const d of ['out', '.next']) rmSync(d, { recursive: true, force: true });
const r = spawnSync(process.execPath, ['node_modules/next/dist/bin/next', 'build'], { stdio: 'inherit', env: { ...process.env, SITE_EXPORT: '1', SITE_BASE_PATH: base } });
if (r.status) process.exit(r.status ?? 1);
for (const f of ['index.html', 'history.html', 'behind-the-scenes.html', '404.html']) if (!existsSync(`out/${f}`)) { console.error(`Missing out/${f}`); process.exit(1); }
if (!readFileSync('out/index.html', 'utf8').includes('Content-Security-Policy')) { console.error('The security policy is missing'); process.exit(1); }
writeFileSync('out/.nojekyll', ''); console.log(`Site ready in out/, for ${base || '/'}`);
