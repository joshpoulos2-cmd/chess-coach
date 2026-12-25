import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vitest/config';

const at = (p: string) => fileURLToPath(new URL(p, import.meta.url));
export default defineConfig({ root: at('..'), test: { include: ['scripts/build-safe.test.ts'] } });
