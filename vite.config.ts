import { defineConfig } from 'vite';
import preact from '@preact/preset-vite';
import { VitePWA } from 'vite-plugin-pwa';
import { fileURLToPath } from 'node:url';

const at = (p: string) => fileURLToPath(new URL(p, import.meta.url));

export default defineConfig({
  base: './',
  resolve: {
    alias: {
      '#openings': at('./src/content/openings.ts'), '#bites': at('./src/content/bites.ts'), '#bots': at('./content/bots.mjs'),
      '#lessons': at('./content/all/lessons.mjs'), '#endgames': at('./content/all/endgames.mjs'), '#games': at('./content/all/games.mjs'),
      '#patterns': at('./content/patterns.mjs'), '#glossary': at('./content/glossary.mjs'),
    },
  },
  build: { target: 'es2022', chunkSizeWarningLimit: 1200 },
  plugins: [
    preact(),
    VitePWA({
      registerType: 'prompt',
      injectRegister: false,
      includeAssets: [],
      manifest: {
        name: 'Chess Coach',
        short_name: 'Chess Coach',
        description: 'Learn chess with puzzles, lessons, openings and play.',
        display: 'standalone',
        orientation: 'portrait',
        start_url: './',
        scope: './',
        background_color: '#161814',
        theme_color: '#161814',
        icons: [
          { src: 'icons/icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'icons/icon-512.png', sizes: '512x512', type: 'image/png' },
          { src: 'icons/maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
      workbox: {
        globPatterns: ['**/*.{js,css,html,svg,png,webp,wasm,json,txt,webmanifest}'],
        maximumFileSizeToCacheInBytes: 40 * 1024 * 1024,
        cleanupOutdatedCaches: true,
        // The engine worker reads its wasm path from the URL fragment.
        ignoreURLParametersMatching: [/.*/],
      },
    }),
  ],
  test: { include: ['tests/**/*.test.ts'], exclude: ['tests/style-strength/**', '**/node_modules/**'] },
} as never);
