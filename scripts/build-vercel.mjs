/* What Vercel runs for every deployment (see vercel.json). If a check fails, the build stops and the live site stays as it was.
   Vercel sets both variables by itself, so there is nothing to configure. */
import { spawnSync } from 'node:child_process';

const host = process.env.VERCEL_PROJECT_PRODUCTION_URL, stop = m => { console.error(m); process.exit(1); };
if (process.env.VERCEL_ENV === 'production' && !host) stop('The site address is unknown. Turn on "Enable access to System Environment Variables" in the Vercel project settings, then deploy again.');

const env = { ...process.env, NEXT_TELEMETRY_DISABLED: '1' };
for (const s of ['test', 'build', 'test:seo']) { console.log(`\n> ${s}`); if (spawnSync('npm', ['run', '-s', s], { stdio: 'inherit', env, shell: process.platform === 'win32' }).status) stop(`Not deployed, because "npm run ${s}" failed.`); }
console.log(`\nReady${host ? ` for https://${host}` : ''}`);
