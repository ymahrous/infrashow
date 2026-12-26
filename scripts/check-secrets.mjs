/* Fails if a key or password is in the files, or a package does not come from the official registry with a fingerprint.
   npm run test:security                the files as they are now
   npm run test:security -- --history   every commit too, because a deleted secret can still be read there */
import { spawnSync } from 'node:child_process';
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';

const RULES = [['private key', /-----BEGIN [A-Z ]*PRIVATE KEY/], ['AWS key', /\bAKIA[0-9A-Z]{16}\b/], ['GitHub token', /\b(gh[opsur]_[A-Za-z0-9]{36}|github_pat_\w{60,})/], ['Slack token', /\bxox[abeprs]-[\w-]{10,}/], ['Google key', /\bAIza[\w-]{35}/], ['Stripe key', /\b[rs]k_live_\w{16,}/],
  ['AI service key', /\bsk-[\w-]{32,}/], ['npm token', /\bnpm_[A-Za-z0-9]{36}/], ['Vercel token', /\bvc[a-z]_[A-Za-z0-9]{24,}/], ['web token', /\beyJ[\w-]{10,}\.eyJ[\w-]{10,}\.[\w-]{10,}/], ['address with a password', /\b[a-z][a-z0-9+]*:\/\/[^\s:/@'"`$]+:[^\s@/'"`$]+@/i], ['password', /\b(password|passwd|secret|api_?key|access_?token)\b['"]?\s*[:=]\s*['"][^'"\s]{8,}['"]/i]];
const SKIP = new Set(['node_modules', '.next', '.git', '.vercel', '.test-build', 'out', 'test-results', 'playwright-report']), problems = [];
const scan = (text, where) => text.split('\n').forEach((line, i) => { for (const [name, rule] of RULES) if (rule.test(line)) problems.push(`${where(i)}: looks like a ${name}`); }); // the value itself is never printed

const walk = d => readdirSync(d, { withFileTypes: true }).flatMap(e => SKIP.has(e.name) ? [] : e.isDirectory() ? walk(join(d, e.name)) : [join(d, e.name)]), files = walk('.').filter(f => !/\.(jpg|png|ico|woff2)$/.test(f));
for (const f of files) { if (/(^|[\\/])\.env($|\.)|\.(pem|key|p12|pfx)$/.test(f)) problems.push(`${f}: this kind of file must not be in the project`); scan(readFileSync(f, 'utf8'), i => `${f}:${i + 1}`); }

const packages = Object.entries(JSON.parse(readFileSync('package-lock.json', 'utf8')).packages).filter(([k]) => k);
for (const [name, p] of packages) if (!p.resolved?.startsWith('https://registry.npmjs.org/') || !p.integrity?.startsWith('sha512-')) problems.push(`package-lock.json: ${name} has an unknown source or no fingerprint`);

let commits = 0;
if (process.argv.includes('--history')) {
  const git = a => { const r = spawnSync('git', a, { encoding: 'utf8', maxBuffer: 1 << 29 }); if (r.status !== 0) { console.error('The git history could not be read.'); process.exit(1); } return r.stdout; };
  commits = +git(['rev-list', '--all', '--count']); let commit = ''; const lines = git(['log', '--all', '-p', '--no-color', '--format=commit %h']).split('\n');
  for (const l of lines) { if (/^commit [0-9a-f]{7,}$/.test(l)) commit = l.slice(7); else if (l.startsWith('+')) scan(l.slice(1), () => `commit ${commit}`); }
}
if (problems.length) { console.error([...new Set(problems)].join('\n')); process.exit(1); }
console.log(`Security: ${files.length} files${commits ? `, ${commits} commits` : ''} and ${packages.length} packages checked, no secrets or unknown sources.`);
