// FR-01, FR-02, FR-08, FR-11, FR-32, NFR-01 | AT-01–AT-03, AT-07, AT-13, AT-16, AT-38.
import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: { environment: 'jsdom', include: ['test/**/*.spec.tsx'], restoreMocks: true, pool: 'threads', maxWorkers: 1, minWorkers: 1 },
  esbuild: { jsx: 'automatic' },
});
