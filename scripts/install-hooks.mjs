/* Turns on the check that runs before each commit. Does nothing outside a Git checkout or on a build server. */
import { spawnSync } from 'node:child_process';
import { existsSync } from 'node:fs';

if (existsSync('.git') && !process.env.CI) spawnSync('git', ['config', 'core.hooksPath', '.githooks'], { stdio: 'ignore' });
