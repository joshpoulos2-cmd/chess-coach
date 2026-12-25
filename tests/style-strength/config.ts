import { defineConfig } from 'vite';
import { fileURLToPath } from 'node:url';

export default defineConfig({
  resolve: { alias: {
    '#openings': fileURLToPath(new URL('../../src/content/openings.ts', import.meta.url)),
    '#bots': fileURLToPath(new URL('../../content/bots.mjs', import.meta.url)),
  } },
  test: { include: ['tests/style-strength/style-strength.test.ts'] },
} as never);
