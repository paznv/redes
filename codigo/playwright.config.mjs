import { defineConfig } from '@playwright/test';
export default defineConfig({
  testDir: 'e2e',
  timeout: 30000,
  workers: 2,
  reporter: [['line']],
  use: {
    acceptDownloads: true,
    launchOptions: { executablePath: process.env.CHROME_PATH || undefined },
  },
});
