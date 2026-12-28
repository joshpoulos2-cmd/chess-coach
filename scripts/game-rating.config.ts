import { defineConfig } from 'vitest/config';
import app from '../vite.config';

export default defineConfig({ ...(app as object), test: { include: ['scripts/game-rating.test.ts'] } } as never);
