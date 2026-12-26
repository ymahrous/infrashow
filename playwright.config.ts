import { defineConfig, devices } from '@playwright/test';

/* BROWSER=chromium (or firefox, webkit) limits the run to one browser, for machines without the others. */
/* Tests the build that `npm run build` made, served by Next.js. */
const port = 4173, url = `http://127.0.0.1:${port}/`;
const local = process.env.CHROMIUM_PATH ? { launchOptions: { executablePath: process.env.CHROMIUM_PATH } } : {};
export default defineConfig({
  testDir: 'tests/e2e', timeout: 60_000, expect: { timeout: 20_000 }, forbidOnly: !!process.env.CI, retries: process.env.CI ? 1 : 0, workers: process.env.CI ? 2 : 1,
  reporter: process.env.CI ? [['github'], ['list'], ['html', { open: 'never' }]] : 'list',
  use: { baseURL: url, /* the trace recorder re-reads blob: images, which the security policy blocks */ trace: 'off', screenshot: 'only-on-failure' },
  webServer: { command: `npx next start -p ${port} -H 127.0.0.1`, url, reuseExistingServer: false },
  projects: [
    { name: 'chromium', use: { ...devices['Desktop Chrome'], ...local } },
    { name: 'firefox', use: { ...devices['Desktop Firefox'] } },
    { name: 'webkit', use: { ...devices['Desktop Safari'] } }
  ].filter(p => !process.env.BROWSER || p.name === process.env.BROWSER)
});
