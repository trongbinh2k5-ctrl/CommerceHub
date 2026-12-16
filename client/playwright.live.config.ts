import { defineConfig } from '@playwright/test';
import { launchOptions } from './browser-options';

export default defineConfig({
  testDir: './visual-qa',
  workers: 1,
  timeout: 60000,
  use: {
    baseURL: 'http://127.0.0.1:5173',
    headless: true,
    launchOptions,
    screenshot: 'only-on-failure',
  },
});
