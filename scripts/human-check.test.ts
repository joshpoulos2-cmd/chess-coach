// How often do the bots go wrong, next to real players of the same rating? A bot plays itself with the
// app's own botMove and a full strength engine marks every move.
//   ELO=1200 GAMES=20 OUT=human.txt npx vitest run --config scripts/measure-bots.config.ts scripts/human-check.test.ts
// One line per move: elo, game, ply, score before (mover's side), loss. Compare games of 25 to 33 moves a side, as people's are.
// People, chess.com 3+0 blitz, 336 million moves (May 2026): share of moves losing a pawn or more
// 800s 24.6% of all moves; level positions only: 1200s 14.7%, 2000s 9.3%, 2800s 4.4%.
import { Chess } from 'chess.js';
import { appendFileSync } from 'fs';
import { test } from 'vitest';
import { botMove, WEAK_TABLE } from '../src/core/bot';
import { findBot } from '../src/core/bots';
import { nodeEngine } from './engine-node';

const { ELO, OUT } = process.env as { ELO: string; OUT: string };
const GAMES = Number(process.env.GAMES ?? 20);
const DEPTH = Number(process.env.DEPTH ?? 12);

test.skipIf(!ELO)('human check', async () => {
  const elo = Number(ELO);
  const bot = findBot(process.env.BOT);
  const player = nodeEngine();
  const judge = nodeEngine();
  const cap = (x: number) => Math.max(-1000, Math.min(1000, x));
  for (const [at, row] of Object.entries(JSON.parse(process.env.TUNE ?? '{}') as Record<string, object>)) Object.assign(WEAK_TABLE.find(([e]) => e === Number(at))![1], row);
  for (let g = 0; g < GAMES; g++) {
    const c = new Chess();
    const out: string[] = [];
    let before = (await judge.analyse(c.fen(), { depth: DEPTH })).cp;
    while (!c.isGameOver() && c.history().length < Number(process.env.PLIES ?? 66)) {
      const sign = c.turn() === 'w' ? 1 : -1;
      const u = await botMove(player, c.fen(), elo, undefined, 0, bot);
      c.move({ from: u.slice(0, 2), to: u.slice(2, 4), promotion: u[4] });
      const after = c.isCheckmate() ? sign * 10_000 : c.isGameOver() ? 0 : (await judge.analyse(c.fen(), { depth: DEPTH })).cp;
      out.push(`${process.env.NAME ?? elo} ${g} ${c.history().length} ${cap(sign * before)} ${Math.max(0, cap(sign * before) - cap(sign * after))}\n`);
      before = after;
    }
    appendFileSync(OUT, out.join(''));
  }
  (player as unknown as { worker: { terminate(): void } | null }).worker?.terminate();
  (judge as unknown as { worker: { terminate(): void } | null }).worker?.terminate();
}, 3_600_000);
