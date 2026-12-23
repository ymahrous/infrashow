/* Runs the reference tests and prints the measured differences as a Markdown table. */
import { spawnSync } from 'node:child_process';

const r = spawnSync(process.execPath, ['--test', '--test-reporter=tap', '.test-build/tests/nir/reference.test.js'], { encoding: 'utf8' }), rows = [];
for (const line of r.stdout.split('\n')) { const t = /^(not ok|ok) \d+ - (.*)$/.exec(line), n = /^# (?!Subtest|tests|suites|pass|fail|cancelled|skipped|todo|duration)(.*)$/.exec(line); if (t) rows.push([t[1] === 'ok' ? 'Pass' : '**Fail**', t[2], '']); else if (n && rows.length) rows.at(-1)[2] = n[1]; }
console.log('## NIR model against published reference data\n\n| Result | Check | Measured |\n| --- | --- | --- |'); for (const x of rows) console.log(`| ${x.join(' | ')} |`);
if (!rows.length) console.log('| **Fail** | The tests did not run | |');
