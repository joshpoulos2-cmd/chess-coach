// Does a bot style change strength? Plays one styled bot against the plain bot at the same level.
// Run one pairing per process, several in parallel:
//   PAIR=attacker:1000 OUT=/path/results.txt npx vitest run --config tests/style-strength/config.ts
// Each process stops after GAMES games (default 20) or SECS seconds (default 45), appending
// "style level score games"; run it again until the games add up. STYLE weights live in
// src/core/bots.ts; lower one if its style comes out more than about 75 Elo stronger or weaker.
// OPENINGS=italian,caro also gives the styled side those opening lines, to measure what they add.
import { Chess } from 'chess.js';
import { spawn } from 'child_process';
import { appendFileSync } from 'fs';
import { test } from 'vitest';
import { chooseWeak, WEAK_MULTIPV, weakParams } from '../../src/core/bot';
import { bookMove, type Bot, type Style } from '../../src/core/bots';
import { Engine, type WorkerLike } from '../../src/core/engine';

const engine = new Engine(() => {
  const p = spawn('node', ['node_modules/stockfish/bin/stockfish-19-lite-single.js']);
  const w: WorkerLike = { postMessage: (m) => void p.stdin.write(m + '\n'), terminate: () => void p.kill(), onmessage: null, onerror: null };
  let buffer = '';
  p.stdout.on('data', (d) => { buffer += d; const lines = buffer.split('\n'); buffer = lines.pop()!; for (const l of lines) w.onmessage?.({ data: l }); });
  return w;
});

const move = async (fen: string, elo: number, bot?: Bot) =>
  (bot && bookMove(bot, fen))
  || chooseWeak(fen, (await engine.analyse(fen, { depth: weakParams(elo).depth, multipv: WEAK_MULTIPV, fresh: true })).lines, elo, Math.random, bot);

test('style strength', async () => {
  const [style, level] = process.env.PAIR!.split(':');
  const ids = process.env.OPENINGS?.split(',') ?? [];
  const bot: Bot = {
    id: 'test', name: 'Test', elo: Number(level), style: style as Style, group: '', blurb: '',
    openings: { white: ids, black: ids }, lines: { start: '', win: '', lose: '' },
  };
  const elo = bot.elo;
  const want = Number(process.env.GAMES ?? 20);
  const end = Date.now() + 1000 * Number(process.env.SECS ?? 45);
  let score = 0;
  let games = 0;
  while (games < want && Date.now() < end) {
    const chess = new Chess();
    const styledWhite = games % 2 === 0;
    while (!chess.isGameOver() && chess.history().length < 140) {
      const styled = (chess.turn() === 'w') === styledWhite;
      const u = await move(chess.fen(), elo, styled ? bot : undefined);
      chess.move({ from: u.slice(0, 2), to: u.slice(2, 4), promotion: u[4] });
    }
    if (chess.isCheckmate()) score += (chess.turn() === 'w') !== styledWhite ? 1 : 0;
    else if (chess.isDraw()) score += 0.5;
    else {
      // Too long: judged by a deeper look.
      const cp = (await engine.analyse(chess.fen(), { depth: 10 })).cp * (styledWhite ? 1 : -1);
      score += cp > 300 ? 1 : cp < -300 ? 0 : 0.5;
    }
    games++;
    appendFileSync(process.env.OUT!, `${style} ${elo} ${score} ${games}\n`);
  }
}, 58_000);
