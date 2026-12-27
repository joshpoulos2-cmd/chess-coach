import { defineConfig } from 'vitest/config';
import app from '../vite.config';

export default defineConfig({ ...(app as object), test: { include: ['scripts/measure-bots.test.ts', 'scripts/human-check.test.ts'] } } as never);
