// Run: SHARD=700 npx vitest run --config scripts/calibrate.config.ts
import { Chess } from 'chess.js'; import { spawn } from 'child_process'; import { test } from 'vitest';
import { Engine, type WorkerLike } from '../src/core/engine'; import { chooseWeak, WEAK_MULTIPV, WEAK_TABLE, weakParams } from '../src/core/bot';
const mk = () => new Engine(() => { const p = spawn('node', ['node_modules/stockfish/bin/stockfish-19-lite-single.js']); const w: WorkerLike = { postMessage: (m) => void p.stdin.write(m + '\n'), terminate: () => void p.kill(), onmessage: null, onerror: null }; let b = ''; p.stdout.on('data', (d) => { b += d; const x = b.split('\n'); b = x.pop()!; for (const l of x) w.onmessage?.({ data: l }); }); return w; });
test('calibrate', async () => {
  // TUNE='{"1300":{"temperature":120}}' tries values without editing the app.
  for (const [k, v] of Object.entries(JSON.parse(process.env.TUNE ?? '{}'))) Object.assign(WEAK_TABLE.find(([x]) => x === Number(k))![1], v);
  const [a, opp] = process.env.SHARD!.split('v').map(Number) as [number, number]; const e = mk(); const end = Date.now() + 1000 * Number(process.env.SECS ?? 35);
  let score = 0, games = 0, loss = 0, n = 0, blunders = 0;
  const mv = async (fen: string, elo: number) => elo < 1400 ? chooseWeak(fen, (await e.analyse(fen, { depth: weakParams(elo).depth, multipv: WEAK_MULTIPV, fresh: true })).lines, elo) : (await e.analyse(fen, { movetime: 40, elo, fresh: true })).best;
  while (Date.now() < end) { const c = new Chess(); const aw = games % 2 === 0; let adj: number | null = null;
    while (!c.isGameOver() && c.history().length < 160) { const mine = (c.turn() === 'w') === aw; const fen = c.fen();
      const u = await mv(fen, mine ? a : opp);
      if (mine && process.env.ACPL) { const s = aw ? 1 : -1; const cl = (x: number) => Math.max(-1000, Math.min(1000, x)); const b = await e.analyse(fen, { depth: 9 }); c.move({ from: u.slice(0, 2), to: u.slice(2, 4), promotion: u[4] }); if (!c.isGameOver() && Math.abs(b.cp) < 700) { const f = await e.analyse(c.fen(), { depth: 9 }); const d = Math.max(0, (cl(b.cp) - cl(f.cp)) * s); loss += d; n++; if (d > 200) blunders++; } }
      else c.move({ from: u.slice(0, 2), to: u.slice(2, 4), promotion: u[4] });
      if (Date.now() > end + 5000) break; }
    if (c.isCheckmate()) score += (c.turn() === 'w') !== aw ? 1 : 0; else if (c.isDraw()) score += 0.5; else { const x = await e.analyse(c.fen(), { depth: 10 }); adj = x.cp * (aw ? 1 : -1); score += adj > 300 ? 1 : adj < -300 ? 0 : 0.5; } games++; }
  (await import('fs')).appendFileSync(process.env.OUT!, `${process.env.TUNE ?? ''} ${a} vs ${opp}: ${score}/${games} ACPL ${(loss / n).toFixed(0)} blunders/40 moves ${(blunders / n * 40).toFixed(1)}\n`);
}, 90_000);
