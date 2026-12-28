// How far one game's moves tell a player's level. Bots of known strength play, and the app's own review grades both sides.
//   PAIRS=900v900,900v1200 GAMES=6 OUT=x.txt npx vitest run --config scripts/measure-bots.config.ts scripts/game-rating.test.ts
import { Chess } from 'chess.js';
import { appendFileSync } from 'fs';
import { test } from 'vitest';
import { botMove } from '../src/core/bot';
import { analyseGame } from '../src/core/review';
import { START_FEN } from '../src/core/chess';
import { isError, winPercent } from '../src/core/classify';
import { nodeEngine } from './engine-node';

const { PAIRS, OUT } = process.env as { PAIRS: string; OUT: string };
test.skipIf(!PAIRS)('game rating', async () => {
  const player = nodeEngine(), judge = nodeEngine();
  for (let g = 0; g < Number(process.env.GAMES ?? 6); g++) for (const pair of PAIRS.split(',')) {
    const [a, b] = pair.split('v').map(Number) as [number, number];
    const white = g % 2 ? b : a, black = g % 2 ? a : b;
    const c = new Chess(), moves: string[] = [];
    while (!c.isGameOver() && moves.length < 90) {
      const u = await botMove(player, c.fen(), c.turn() === 'w' ? white : black, undefined, 0);
      c.move({ from: u.slice(0, 2), to: u.slice(2, 4), promotion: u[4] }); moves.push(u);
    }
    const r = await analyseGame(judge, START_FEN, moves, () => false, () => {}, new AbortController().signal, { deepMs: 80 });
    for (const [s, elo, foe] of [[0, white, black], [1, black, white]] as const) {
      const mine = r.moves.map((m, i) => ({ m, i })).filter(({ i }) => i % 2 === s);
      const live = mine.filter(({ i }) => { const w = winPercent(r.evals[i]!.cp); return w > 8 && w < 92; });
      const mean = (x: number[]) => (x.length ? x.reduce((p, q) => p + q, 0) / x.length : 0);
      appendFileSync(OUT, [elo, foe, mine.length, live.length, s ? r.accuracy.black : r.accuracy.white,
        mean(live.map(({ m }) => m.drop)).toFixed(2), mean(live.map(({ m }) => Math.sqrt(m.drop))).toFixed(3),
        mean(live.map(({ m }) => (isError(m.cls) ? 1 : 0))).toFixed(3), mean(live.map(({ m }) => m.accuracy)).toFixed(1)].join(' ') + '\n');
    }
  }
  for (const e of [player, judge]) (e as unknown as { worker: { terminate(): void } | null }).worker?.terminate();
}, 3_600_000);
