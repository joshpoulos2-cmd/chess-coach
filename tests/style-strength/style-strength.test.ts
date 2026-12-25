// Does a bot style change strength? Plays one styled bot against the plain bot at the same level.
//   PAIR=attacker:1500 OUT=/path/results.txt npx vitest run --config tests/style-strength/config.ts
// No new game starts after SECS seconds (default 40); each finished game appends
// "style level result slowest-styled-move-ms". Run shards in parallel (START differs, so colours
// alternate) until the games add up. Weights live in src/core/bots.ts (weight below 1400, strong
// from 1400); lower one if its style comes out more than about 75 Elo stronger or weaker.
// OPENINGS=italian,caro also gives the styled side those opening lines, to measure what they add.
import { Chess } from 'chess.js';
import { spawn } from 'child_process';
import { appendFileSync } from 'fs';
import { test } from 'vitest';
import { botMove } from '../../src/core/bot';
import type { Bot, Style } from '../../src/core/bots';
import { Engine, type WorkerLike } from '../../src/core/engine';

const engine = new Engine(() => {
  const p = spawn('node', ['node_modules/stockfish/bin/stockfish-19-lite-single.js']);
  const w: WorkerLike = { postMessage: (m) => void p.stdin.write(m + '\n'), terminate: () => void p.kill(), onmessage: null, onerror: null };
  let buffer = '';
  p.stdout.on('data', (d) => { buffer += d; const lines = buffer.split('\n'); buffer = lines.pop()!; for (const l of lines) w.onmessage?.({ data: l }); });
  return w;
});

test('style strength', async () => {
  const [style, level] = process.env.PAIR!.split(':');
  const ids = process.env.OPENINGS?.split(',') ?? [];
  const elo = Number(level);
  const bot: Bot = {
    id: 'test', name: 'Test', elo, style: style as Style, group: '', blurb: '',
    openings: { white: ids, black: ids }, lines: { start: '', win: '', lose: '' },
  };
  const end = Date.now() + 1000 * Number(process.env.SECS ?? 40);
  const start = Number(process.env.START ?? 0);
  for (let games = 0; games < Number(process.env.GAMES ?? 20) && Date.now() < end; games++) {
    const chess = new Chess();
    const styledWhite = (start + games) % 2 === 0;
    let slowest = 0;
    let verdict: number | null = null;
    while (!chess.isGameOver() && verdict === null) {
      const styled = (chess.turn() === 'w') === styledWhite;
      const at = Date.now();
      const u = await botMove(engine, chess.fen(), elo, undefined, 0, styled ? bot : undefined);
      if (styled) slowest = Math.max(slowest, Date.now() - at);
      chess.move({ from: u.slice(0, 2), to: u.slice(2, 4), promotion: u[4] });
      // Decided or too long: judged by a deeper look.
      const ply = chess.history().length;
      if (!chess.isGameOver() && ply % 10 === 0) {
        const cp = (await engine.analyse(chess.fen(), { depth: 10 })).cp * (styledWhite ? 1 : -1);
        if (Math.abs(cp) > 600 || ply >= 140) verdict = cp > 300 ? 1 : cp < -300 ? 0 : 0.5;
      }
    }
    const score = verdict ?? (chess.isCheckmate() ? Number((chess.turn() === 'w') !== styledWhite) : 0.5);
    appendFileSync(process.env.OUT!, `${style} ${elo} ${score} ${slowest}\n`);
  }
}, 180_000);
