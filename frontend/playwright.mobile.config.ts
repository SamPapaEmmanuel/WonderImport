import { defineConfig, devices } from '@playwright/test';

/** Isolated layout checks: all application API responses are mocked, with no business-data writes. */
export default defineConfig({
  testDir: './e2e',
  testMatch: /mobile-layout\.spec\.ts/,
  timeout: 60_000,
  expect: { timeout: 15_000 },
  workers: 1,
  reporter: 'list',
  use: { baseURL: 'http://localhost:3000', screenshot: 'only-on-failure', trace: 'retain-on-failure' },
  webServer: {
    command: 'npm run dev',
    url: 'http://localhost:3000/login',
    reuseExistingServer: !process.env.CI,
    timeout: 120_000,
  },
  projects: [
    { name: 'iphone-14-pro', use: { ...devices['iPhone 14 Pro'] } },
    { name: 'iphone-14-pro-landscape', use: { ...devices['iPhone 14 Pro'], viewport: { width: 852, height: 393 } } },
  ],
});
