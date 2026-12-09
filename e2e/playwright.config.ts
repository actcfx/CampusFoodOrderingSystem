// FR-01–FR-33, NFR-01 | AT-01–AT-50 | UML: Student UI, Merchant Back Office and Administration System.
import { defineConfig } from '@playwright/test';

// Keep page contents containing account credentials out of automatic failure snapshots.
process.env.PLAYWRIGHT_NO_COPY_PROMPT = '1';

export default defineConfig({
  testDir: './tests',
  testMatch: '**/*.spec.ts',
  globalTeardown: './tests/cleanup.ts',
  fullyParallel: false,
  workers: 1,
  timeout: 30000,
  expect: { timeout: 5000 },
  reporter: 'list',
  outputDir: './test-results',
  use: {
    baseURL: 'http://127.0.0.1:5173',
    trace: 'off', screenshot: 'off', video: 'off',
  },
  webServer: [
    { command: 'node tests/start-backend.cjs', url: 'http://127.0.0.1:3000/api/catalog/merchants', reuseExistingServer: false },
    { command: 'node ../frontend/node_modules/vite/bin/vite.js --host 127.0.0.1 --port 5173 --strictPort', url: 'http://127.0.0.1:5173', cwd: '../frontend', reuseExistingServer: false },
  ],
});
