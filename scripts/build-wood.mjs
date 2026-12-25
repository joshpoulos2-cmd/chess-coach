// Draws the wood board and wood pieces (public/wood, public/pieces/wood) from scripts/wood.
// Nothing is downloaded. A headless Chrome only packs the pixels as WebP.
// Run: node scripts/build-wood.mjs   (CHROME=/path/to/chrome if it is elsewhere)
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { renderBoard, renderPlank } from './wood/board.mjs';
import { pieceSvg, SIZE } from './wood/pieces.mjs';

const root = new URL('../public/', import.meta.url);
const chrome = process.env.CHROME ?? '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const profile = fs.mkdtempSync(path.join(os.tmpdir(), 'wood-'));
const child = spawn(chrome, ['--headless=new', '--remote-debugging-port=0', `--user-data-dir=${profile}`, 'about:blank'], { stdio: ['ignore', 'ignore', 'pipe'] });
const port = await new Promise((done) => child.stderr.on('data', (d) => { const m = /ws:\/\/127\.0\.0\.1:(\d+)/.exec(d); if (m) done(m[1]); }));
const page = (await (await fetch(`http://127.0.0.1:${port}/json/list`)).json()).find((t) => t.type === 'page');
const ws = new WebSocket(page.webSocketDebuggerUrl);
await new Promise((done) => (ws.onopen = done));
let id = 0;
const evaluate = (expression) => new Promise((done, fail) => {
  const mine = ++id;
  const on = (e) => {
    const m = JSON.parse(e.data);
    if (m.id !== mine) return;
    ws.removeEventListener('message', on);
    if (m.result?.exceptionDetails || m.error) fail(new Error(e.data));
    else done(m.result.result.value);
  };
  ws.addEventListener('message', on);
  ws.send(JSON.stringify({ id: mine, method: 'Runtime.evaluate', params: { expression, returnByValue: true, awaitPromise: true } }));
});

async function write(file, image, quality) {
  const url = await evaluate(`(() => {
    const bytes = Uint8ClampedArray.from(atob('${Buffer.from(image.data.buffer).toString('base64')}'), (c) => c.charCodeAt(0));
    const canvas = Object.assign(document.createElement('canvas'), { width: ${image.width}, height: ${image.height} });
    canvas.getContext('2d').putImageData(new ImageData(bytes, ${image.width}, ${image.height}), 0, 0);
    return canvas.toDataURL('image/webp', ${quality});
  })()`);
  const out = new URL(file, root);
  fs.mkdirSync(new URL('.', out), { recursive: true });
  fs.writeFileSync(out, Buffer.from(url.split(',')[1], 'base64'));
  console.log(file, Math.round(fs.statSync(out).size / 1024), 'KB');
}

async function writeSvg(file, svg, size, quality) {
  const url = await evaluate(`(async () => {
    const img = new Image();
    img.src = 'data:image/svg+xml;base64,${Buffer.from(svg).toString('base64')}';
    await img.decode();
    const canvas = Object.assign(document.createElement('canvas'), { width: ${size}, height: ${size} });
    canvas.getContext('2d').drawImage(img, 0, 0, ${size}, ${size});
    return canvas.toDataURL('image/webp', ${quality});
  })()`);
  const out = new URL(file, root);
  fs.writeFileSync(out, Buffer.from(url.split(',')[1], 'base64'));
  console.log(file, Math.round(fs.statSync(out).size / 1024), 'KB');
}

const only = process.argv[2]; // "board" or "pieces" to redo just one
try {
  if (only !== 'pieces') {
    await write('wood/board.webp', renderBoard(), 0.8);
    await write('wood/plank.webp', renderPlank(), 0.62);
  }
  if (only !== 'board') for (const c of 'wb') for (const t of 'PNBRQK') await writeSvg(`pieces/wood/${c}${t}.webp`, pieceSvg(c, t), SIZE, 0.92);
} finally {
  ws.close();
  child.kill();
}
