/* Fails if the app gains an outside service, a worker, a key or an extra runtime package.
   The two Vercel packages are the one exception: the owner chose them, and the privacy policy describes them. */
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';

const problems = [], allowed = ['@vercel/analytics', '@vercel/speed-insights', 'next', 'react', 'react-dom'];
for (const d of Object.keys(JSON.parse(readFileSync('package.json', 'utf8')).dependencies)) if (!allowed.includes(d)) problems.push(`package.json: runtime package "${d}"`);
// ${host} is the site's own address
const rules = [[/https?:\/\/(?!www\.w3\.org\/|schema\.org'|\$\{host\}`)/, 'outside address'], [/\b(fetch|importScripts)\s*\(|XMLHttpRequest|WebSocket|EventSource|sendBeacon/, 'network call'], [/new (Shared)?Worker|serviceWorker/, 'worker'], [/api[_-]?key|secret|bearer /i, 'key or secret'], [/process\.env\.(?!NODE_ENV\b|VERCEL_PROJECT_PRODUCTION_URL\b)/, 'environment variable'], [/next\/font\/google/, 'font downloaded from outside']];
const walk = d => readdirSync(d, { withFileTypes: true }).flatMap(e => e.isDirectory() ? walk(join(d, e.name)) : [join(d, e.name)]);
const files = ['app', 'components', 'lib'].flatMap(walk).filter(f => !/[\\/]fonts[\\/][^\\/]+(-OFL\.txt|\.woff2)$/.test(f)); // font files and their licence texts are not code
for (const f of files) readFileSync(f, 'utf8').split('\n').forEach((line, i) => { for (const [re, what] of rules) if (re.test(line) && !(what === 'outside address' && /lib[\\/]sources\.ts$/.test(f))) problems.push(`${f}:${i + 1}: ${what}`); });
if (problems.length) { console.error(problems.join('\n')); process.exit(1); }
console.log(`Standalone: ${files.length} files checked, no other outside services.`);
