import { defineConfig } from '@playwright/test';

export default defineConfig({
  testDir: './tests/e2e',
  fullyParallel: true,
  // One browser per worker. With four or more open at once on Simon's PC, page
  // loads hang for 10 to 40 seconds and tests fail at random; one or two never did.
  workers: 2,
  use: {
    baseURL: 'http://localhost:4321',
    // The main pages are drawn live (WebGL), so test them in the full browser on the
    // real graphics card, the way visitors see them.
    channel: 'chromium',
    launchOptions: { args: ['--enable-gpu', '--ignore-gpu-blocklist'] },
  },
  webServer: {
    command: 'npm run build && npm run preview',
    url: 'http://localhost:4321',
    reuseExistingServer: !process.env.CI,
    timeout: 120_000,
  },
});
