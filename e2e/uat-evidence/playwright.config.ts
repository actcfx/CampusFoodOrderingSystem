import { defineConfig } from '@playwright/test';
import { resolve } from 'node:path';
process.env.PLAYWRIGHT_NO_COPY_PROMPT = '1';
export default defineConfig({
    testDir: '.', testMatch: '*.spec.ts', workers: 1, fullyParallel: false,
    timeout: 30000, expect: { timeout: 5000 },
    reporter: [['list'], ['json', { outputFile: process.env.UAT_RESULTS ? resolve(process.env.UAT_RESULTS) : resolve(__dirname, 'results.json') }]],
    outputDir: '/tmp/campus-s10-playwright-output',
    use: { baseURL: 'http://127.0.0.1:5174', trace: 'off', screenshot: 'off', video: 'off' }
});
