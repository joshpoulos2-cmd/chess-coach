import { defineConfig } from 'vite';
import preact from '@preact/preset-vite';
import { VitePWA } from 'vite-plugin-pwa';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { statSync } from 'node:fs';

const at = (p: string) => fileURLToPath(new URL(p, import.meta.url));

/** Unhinged bots: sources and `known` notes stay out of the app, and the long part loads on its own. */
const unhinged = () => ({
  name: 'unhinged',
  enforce: 'pre' as const,
  async load(this: { addWatchFile: (f: string) => void }, id: string) {
    const [file, part] = id.split('?') as [string, string?];
    if (!/content\/unhinged\/(more\/)?[^/]+\.mjs$/.test(file) || (part !== 'meta' && part !== 'body')) return null;
    this.addWatchFile(file);
    const data = (await import(`${pathToFileURL(file).href}?${statSync(file).mtimeMs}`)).default;
    const bare = (rants: Record<string, unknown>[]) => rants.map(({ source, known, ...r }) => r);
    // A batch of extra rants is a list and nothing else.
    if (Array.isArray(data)) return `export default ${JSON.stringify(bare(data))}`;
    const { hello, react, teach, rants, openers, closers, topics, ...meta } = data;
    const body = { hello, react, teach, rants: bare(rants), openers, closers, topics };
    return `export default ${JSON.stringify(part === 'meta' ? meta : body)}`;
  },
});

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
    unhinged(),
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
        // The big pools (src/core/pools.ts) are far too big for the first download: each file is kept once read.
        globIgnores: ['data/facts/**', 'data/theories/**'],
        runtimeCaching: [{ urlPattern: /\/data\/(facts|theories)\/[^/]+\.json$/, handler: 'StaleWhileRevalidate', options: { cacheName: 'pools' } }],
        // The engine worker reads its wasm path from the URL fragment.
        ignoreURLParametersMatching: [/.*/],
      },
    }),
  ],
  test: { include: ['tests/**/*.test.ts'], exclude: ['tests/style-strength/**', '**/node_modules/**'] },
} as never);
