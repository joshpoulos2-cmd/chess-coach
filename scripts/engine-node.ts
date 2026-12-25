// The app's Engine class over the bundled Stockfish running in Node, for the build scripts.
import { spawn } from 'child_process';
import { Engine, type WorkerLike } from '../src/core/engine';

export const nodeEngine = () => new Engine(() => {
  const p = spawn('node', ['node_modules/stockfish/bin/stockfish-19-lite-single.js']);
  const w: WorkerLike = { postMessage: (m) => void p.stdin.write(`${m}\n`), terminate: () => void p.kill(), onmessage: null, onerror: null };
  let buf = '';
  p.stdout.on('data', (d) => {
    buf += d;
    const lines = buf.split('\n');
    buf = lines.pop()!;
    for (const l of lines) w.onmessage?.({ data: l });
  });
  return w;
});
