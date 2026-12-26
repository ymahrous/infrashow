/* Keeps code, docs, SEO and tests in step.
   npm run sync           after any change: moves the page dates, runs every check and test, then records the result in sync.json
   npm run sync -- --no-browser   the same without the browser tests
   npm run sync -- --browser=chromium   the same in one browser, for machines without the others
   npm run check:sync     quick check, run before each commit, by GitHub Actions and by Vercel
   npm run check:sync -- --base origin/main   also requires a change to the app to come with changed tests and docs */
import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { existsSync, readFileSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const args = process.argv.slice(2), problems = [], read = f => readFileSync(f, 'utf8');
const DOCS = ['README.md', 'AGENTS.md', 'CLAUDE.md', 'ARCHITECTURE.md', 'CONSTITUTION.md'], ROOTS = ['.githooks', '.github', 'app', 'components', 'lib', 'public', 'scripts', 'tests', 'types'], CONFIG = ['next.config.ts', 'package.json', 'package-lock.json', 'playwright.config.ts', 'tsconfig.json', 'tsconfig.test.json', 'vercel.json'];
const walk = d => readdirSync(d).sort().flatMap(n => { const p = join(d, n); return statSync(p).isDirectory() ? walk(p) : [p.replaceAll('\\', '/')]; });
const files = [...ROOTS.filter(d => existsSync(d)).flatMap(walk), ...CONFIG].filter(f => !f.endsWith('.DS_Store'));
const digest = (list, clean = s => s) => { const h = createHash('sha256'); for (const f of list) { h.update(f); h.update(/\.(tsx?|mjs|css|json|yml|md|txt|svg|py)$/.test(f) ? clean(read(f).replaceAll('\r\n', '\n')) : readFileSync(f)); } return h.digest('hex').slice(0, 24); };
const undated = s => s.replace(/UPDATED = '[\d-]+'/g, 'UPDATED');
const pages = walk('app').filter(f => f.endsWith('/page.tsx')), legal = pages.filter(f => /app\/(privacy|terms)\//.test(f)), content = [...pages.filter(f => !legal.includes(f)), 'components/HomeGuide.tsx', 'lib/faq.ts', 'lib/site.ts', 'lib/sources.ts'];
const state = () => ({ code: digest(files), docs: digest(DOCS), content: digest(content, undated), legal: digest(legal) });

function checkDocs() { // every part is described, and nothing described is missing
  for (const d of DOCS) if (!existsSync(d)) problems.push(`${d} is missing`); if (problems.length) return;
  const all = DOCS.map(read).join('\n'), map = read('ARCHITECTURE.md'), scripts = Object.keys(JSON.parse(read('package.json')).scripts);
  for (const f of files.filter(f => /^(components|lib|scripts)\/.*\.(tsx?|mjs|py)$/.test(f))) if (!map.includes(`\`${f}\``)) problems.push(`ARCHITECTURE.md does not describe ${f}`);
  for (const p of pages) { const route = p.slice(3, -9) || '/'; if (!map.includes(`\`${route}\``)) problems.push(`ARCHITECTURE.md does not list the page ${route}`); }
  for (const s of scripts.filter(s => !['prepare', 'typecheck', 'test:build'].includes(s))) if (!all.includes(s === 'test' || s === 'start' ? `npm ${s}` : `npm run ${s}`)) problems.push(`No document explains npm run ${s}`);
  for (const d of DOCS) { for (const m of read(d).matchAll(/`((?:app|components|lib|scripts|tests|docs|types|public)\/[\w./-]*\w)`/g)) if (!existsSync(m[1])) problems.push(`${d} mentions ${m[1]}, which does not exist`);
    for (const m of read(d).matchAll(/npm run ([\w:]+)/g)) if (!scripts.includes(m[1])) problems.push(`${d} mentions npm run ${m[1]}, which does not exist`);
    for (const m of read(d).matchAll(/\]\((?!https?:|#)([^)#]+)/g)) if (!existsSync(m[1])) problems.push(`${d} links to ${m[1]}, which does not exist`); }
}
function checkChange(base) { // a change to the app comes with tests and docs, or a commit line that says why not
  const git = (...a) => spawnSync('git', a, { encoding: 'utf8' }), diff = git('diff', '--name-only', `${base}...HEAD`); if (diff.status) { problems.push(`Cannot compare with ${base}: ${diff.stderr.trim()}`); return; }
  const changed = diff.stdout.split('\n').filter(Boolean), app = changed.filter(f => /^(app|components|lib)\//.test(f)); if (!app.length || /^Sync-Reviewed: \S.{9,}/m.test(git('log', '--format=%B', `${base}..HEAD`).stdout)) return;
  if (!changed.some(f => f.startsWith('tests/'))) problems.push('The app changed but no test did.'); if (!changed.some(f => DOCS.includes(f))) problems.push('The app changed but no document did.');
  if (problems.length) problems.push('If nothing needs updating, say why in a commit message line: Sync-Reviewed: <reason>');
}
const fail = title => { console.error(`${title}\n${problems.map(p => `- ${p}`).join('\n')}`); process.exit(1); };

checkDocs();
const saved = existsSync('sync.json') ? JSON.parse(read('sync.json')) : {};
if (args.includes('--check')) {
  const now = state(); for (const [k, what] of [['code', 'code or tests'], ['docs', 'documents']]) if (saved[k] !== now[k]) problems.push(`The ${what} changed after the last npm run sync`);
  if (args.includes('--base')) checkChange(args[args.indexOf('--base') + 1]); if (problems.length) fail('Not in step. Update the docs, tests and SEO text the change affects, then run npm run sync.'); console.log(`In step: ${files.length} files, ${pages.length} pages, ${DOCS.length} documents.`);
} else {
  if (problems.length) fail('Fix these first:');
  const d = new Date(), today = `${d.getFullYear()}-${`${d.getMonth() + 1}`.padStart(2, '0')}-${`${d.getDate()}`.padStart(2, '0')}`, now = state(), move = (name, on) => { if (on) writeFileSync('lib/site.ts', read('lib/site.ts').replace(new RegExp(`(\\b${name} = ')[\\d-]+`), (_, a) => a + today)); };
  move('(?<!LEGAL_)UPDATED', saved.content !== now.content); move('LEGAL_UPDATED', saved.legal !== now.legal);
  const env = { ...process.env, VERCEL_PROJECT_PRODUCTION_URL: 'example.com' }, browser = !args.includes('--no-browser'), only = args.find(a => a.startsWith('--browser='))?.slice(10);
  for (const s of ['typecheck', 'test:standalone', 'test:security', 'test:nir', 'test:unit', 'build', 'test:seo', ...(browser ? ['test:e2e'] : [])]) { console.log(`\n> ${s}`); if (spawnSync('npm', ['run', '-s', s, ...(only && s === 'test:e2e' ? ['--', `--project=${only}`] : [])], { stdio: 'inherit', env, shell: process.platform === 'win32' }).status) { problems.push(`npm run ${s} failed`); fail('Not recorded, because a check failed:'); } }
  writeFileSync('sync.json', `${JSON.stringify({ note: 'Written by npm run sync. Do not edit.', ...state(), browserTests: browser ? only ?? 'all' : 'none' }, null, 2)}\n`); console.log('\nEverything is in step.');
}
