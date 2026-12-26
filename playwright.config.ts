import { defineConfig, devices } from '@playwright/test';

/* Tests the build that `npm run build` made, served by Next.js. Add "-- --project=chromium" (or firefox, webkit) for one browser. */
const port = 4173, url = `http://127.0.0.1:${port}/`;
export default defineConfig({
  testDir: 'tests/e2e', timeout: 60_000, expect: { timeout: 20_000 }, forbidOnly: !!process.env.CI, retries: process.env.CI ? 1 : 0, workers: process.env.CI ? 2 : 1,
  reporter: process.env.CI ? [['github'], ['list'], ['html', { open: 'never' }]] : 'list',
  use: { baseURL: url, /* the trace recorder re-reads blob: images, which the security policy blocks */ trace: 'off', screenshot: 'only-on-failure' },
  webServer: { command: `npx next start -p ${port} -H 127.0.0.1`, url, reuseExistingServer: false },
  projects: [
    { name: 'chromium', use: { ...devices['Desktop Chrome'] } },
    { name: 'firefox', use: { ...devices['Desktop Firefox'] } },
    { name: 'webkit', use: { ...devices['Desktop Safari'] } }
  ]
});
