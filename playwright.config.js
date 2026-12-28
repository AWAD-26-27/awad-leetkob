import { defineConfig } from '@playwright/test';

export default defineConfig({
  testDir: 'e2e',
  retries: 0,
  workers: 1,
  projects: [
    { name: 'publish', testMatch: /publish\.spec\.js/ },
    { name: 'e2e', testIgnore: /publish\.spec\.js/, dependencies: ['publish'] },
  ],
  use: {
    baseURL: 'http://localhost:3007',
    launchOptions: { executablePath: process.env.CHROME_PATH || undefined },
  },
  webServer: {
    command: 'node src/server.js',
    env: { PORT: '3007' },
    url: 'http://localhost:3007',
    reuseExistingServer: false,
  },
});
