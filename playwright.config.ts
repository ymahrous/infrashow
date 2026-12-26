import { defineConfig, devices } from '@playwright/test';

/* BROWSER=chromium (or firefox, webkit) limits the run to one browser, for machines without the others. */
/* TARGET=server tests the Next.js server; otherwise the static site in out/, exactly as it is published. */
const server = process.env.TARGET === 'server', port = 4173, base = server ? '' : (process.env.SITE_BASE_PATH ?? '').replace(/\/+$/, ''), url = `http://127.0.0.1:${port}${base}/`;
const local = process.env.CHROMIUM_PATH ? { launchOptions: { executablePath: process.env.CHROMIUM_PATH } } : {};
export default defineConfig({
  testDir: 'tests/e2e', timeout: 60_000, expect: { timeout: 20_000 }, forbidOnly: !!process.env.CI, retries: process.env.CI ? 1 : 0, workers: process.env.CI ? 2 : 1,
  reporter: process.env.CI ? [['github'], ['list'], ['html', { open: 'never' }]] : 'list',
  use: { baseURL: url, /* the trace recorder re-reads blob: images, which the security policy blocks */ trace: 'off', screenshot: 'only-on-failure' },
  webServer: { command: server ? `npx next start -p ${port} -H 127.0.0.1` : 'node scripts/serve.mjs', url, env: { PORT: `${port}`, SITE_BASE_PATH: base }, reuseExistingServer: false },
  projects: [
    { name: 'chromium', use: { ...devices['Desktop Chrome'], ...local } },
    { name: 'firefox', use: { ...devices['Desktop Firefox'] } },
    { name: 'webkit', use: { ...devices['Desktop Safari'] } }
  ].filter(p => !process.env.BROWSER || p.name === process.env.BROWSER)
});
