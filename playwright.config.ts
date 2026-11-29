import { defineConfig } from '@playwright/test';

const baseURL = process.env.BASE_URL ?? 'https://the-unresolved-room.netlify.app';

export default defineConfig({
  testDir: './tests/e2e',
  timeout: 30_000,
  retries: 0,
  use: {
    baseURL,
    headless: true,
    trace: 'retain-on-failure',
  },
});
