/* What Vercel runs for every deployment (see vercel.json). If a check fails, the build stops and the live site stays as it was. */
import { spawnSync } from 'node:child_process';

const live = process.env.VERCEL_ENV === 'production', stop = m => { console.error(m); process.exit(1); };
const host = process.env.VERCEL_PROJECT_PRODUCTION_URL, url = (process.env.SITE_URL || (host ? `https://${host}` : '')).replace(/\/+$/, '');
if (url && !/^https?:\/\/[\w.-]+(:\d+)?$/.test(url)) stop(`SITE_URL must look like https://example.com, without a folder, not "${url}"`);
if (live && !process.env.CONTACT_EMAIL?.trim()) stop('Add the environment variable CONTACT_EMAIL in the Vercel project settings, then deploy again. The privacy policy needs a contact address.');
if (live && !url) stop('The site address is unknown. Turn on "Enable access to System Environment Variables" in the Vercel project settings, or add SITE_URL.');

const env = { ...process.env, SITE_URL: url, NEXT_TELEMETRY_DISABLED: '1' };
for (const s of ['test', 'build', 'test:seo']) { console.log(`\n> ${s}`); if (spawnSync('npm', ['run', '-s', s], { stdio: 'inherit', env, shell: process.platform === 'win32' }).status) stop(`Not deployed, because "npm run ${s}" failed.`); }
console.log(`\nReady for ${url || 'a preview without a known address'}`);
