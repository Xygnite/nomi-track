import { defineConfig } from 'vitest/config';
import path from 'node:path';

export default defineConfig({
  test: { environment: 'node', globals: false, testTimeout: 20_000 }, // each file boots its own PGlite
  resolve: { alias: { '@': path.resolve(__dirname) } },
});
