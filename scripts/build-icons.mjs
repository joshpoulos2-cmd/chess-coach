// Draws the app icons (a white knight on green) as PNG into public/icons. The knight is our own drawing.
// A headless Chrome only turns the drawing into pixels.
// Run: node scripts/build-icons.mjs   (CHROME=/path/to/chrome if it is elsewhere)
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const root = new URL('../public/', import.meta.url);
const HORSE = 'M34 72C34 60 51 56 51 43C45 47.5 38 46 33.5 52.5C31 56 26 57.5 22.5 54.5C18.5 51 18.5 46.5 21.5 42.5L36.5 23.5L37.5 11.5Q43 14 47 19C64 21.5 75 35 74 54C73.7 61 72 66 71.5 72Z';
const MANE = 'M53.5 27.5C61.5 32 66 40.5 65.5 51';

/** share = how much of the icon the knight fills. The drawing is 80 units tall, centred on 48, 51. */
function svg(size, share) {
  const scale = (size * share) / 80;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}">
  <linearGradient id="g" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#76ac4a"/><stop offset="1" stop-color="#568434"/></linearGradient>
  <rect width="${size}" height="${size}" fill="url(#g)"/>
  <g transform="translate(${size / 2} ${size / 2}) scale(${scale}) translate(-49 -51)" fill="#f6f7f0">
    <path d="${HORSE}" stroke="#f6f7f0" stroke-width="2" stroke-linejoin="round"/>
    <rect x="29" y="76" width="47" height="5" rx="2.5"/><rect x="24" y="83.5" width="57" height="8" rx="3"/>
    <circle cx="40" cy="31" r="2.6" fill="#3e5c28"/><circle cx="25.5" cy="48.5" r="1.5" fill="#3e5c28"/>
    <path d="${MANE}" fill="none" stroke="#6b9c42" stroke-width="3" stroke-linecap="round"/>
  </g></svg>`;
}

const chrome = process.env.CHROME ?? '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const profile = fs.mkdtempSync(path.join(os.tmpdir(), 'icons-'));
const child = spawn(chrome, ['--headless=new', '--remote-debugging-port=0', `--user-data-dir=${profile}`, 'about:blank'], { stdio: ['ignore', 'ignore', 'pipe'] });
const port = await new Promise((done) => child.stderr.on('data', (d) => { const m = /ws:\/\/127\.0\.0\.1:(\d+)/.exec(d); if (m) done(m[1]); }));
const page = (await (await fetch(`http://127.0.0.1:${port}/json/list`)).json()).find((t) => t.type === 'page');
const ws = new WebSocket(page.webSocketDebuggerUrl);
await new Promise((done) => (ws.onopen = done));
const evaluate = (expression) => new Promise((done, fail) => {
  ws.onmessage = (e) => {
    const m = JSON.parse(e.data);
    if (m.id !== 1) return;
    if (m.result?.exceptionDetails || m.error) fail(new Error(e.data));
    else done(m.result.result.value);
  };
  ws.send(JSON.stringify({ id: 1, method: 'Runtime.evaluate', params: { expression, returnByValue: true, awaitPromise: true } }));
});

try {
  fs.mkdirSync(new URL('icons/', root), { recursive: true });
  for (const [name, size, share] of [['icon-192', 192, 0.68], ['icon-512', 512, 0.68], ['apple-touch-icon', 180, 0.68], ['maskable-512', 512, 0.55]]) {
    const url = await evaluate(`(async () => {
      const img = new Image();
      img.src = 'data:image/svg+xml;base64,${Buffer.from(svg(size, share)).toString('base64')}';
      await img.decode();
      const canvas = Object.assign(document.createElement('canvas'), { width: ${size}, height: ${size} });
      canvas.getContext('2d').drawImage(img, 0, 0);
      return canvas.toDataURL('image/png');
    })()`);
    fs.writeFileSync(new URL(`icons/${name}.png`, root), Buffer.from(url.split(',')[1], 'base64'));
  }
  console.log('icons written');
} finally {
  ws.close();
  child.kill();
  await new Promise((done) => child.on('exit', done));
  fs.rmSync(profile, { recursive: true, force: true });
}
