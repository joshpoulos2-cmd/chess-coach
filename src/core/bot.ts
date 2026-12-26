import { Chess } from 'chess.js';
import { bookMove, restyle, restyleStrong, STYLES, type Bot } from './bots';
import { uciOf } from './chess';
import type { Engine, PvLine } from './engine';

export const BOT_LEVELS = Array.from({ length: 21 }, (_, i) => 400 + i * 100);
export const nearestLevel = (elo: number) => Math.min(2400, Math.max(400, Math.round(elo / 100) * 100));

interface WeakParams { depth: number; maxLoss: number; temperature: number; missTactic: number; takeMate: number }

/** Tuned by self-play, see scripts/measure-bots.test.ts. Interpolated between rows. */
export const WEAK_TABLE: [number, WeakParams][] = [
  [400, { depth: 1, maxLoss: 650, temperature: 260, missTactic: 0.45, takeMate: 0.45 }],
  [700, { depth: 2, maxLoss: 540, temperature: 180, missTactic: 0.35, takeMate: 0.65 }],
  [1000, { depth: 3, maxLoss: 445, temperature: 155, missTactic: 0.24, takeMate: 0.81 }],
  // Without its own row, 1150 rounded up to the depth of 1300 and played only about 50 points below it.
  [1150, { depth: 3, maxLoss: 410, temperature: 135, missTactic: 0.2, takeMate: 0.87 }],
  [1300, { depth: 4, maxLoss: 350, temperature: 120, missTactic: 0.15, takeMate: 0.97 }],
];

export function weakParams(elo: number): WeakParams {
  const i = Math.min(WEAK_TABLE.length - 2, Math.max(0, WEAK_TABLE.findIndex((_, j) => elo < (WEAK_TABLE[j + 1]?.[0] ?? Infinity))));
  const [e0, a] = WEAK_TABLE[i]!;
  const [e1, b] = WEAK_TABLE[i + 1]!;
  const f = Math.max(0, Math.min(1.34, (elo - e0) / (e1 - e0)));
  const mix = (k: keyof WeakParams) => a[k] + (b[k] - a[k]) * f;
  return {
    depth: Math.round(mix('depth')), maxLoss: mix('maxLoss'), temperature: mix('temperature'),
    missTactic: mix('missTactic'), takeMate: Math.min(1, mix('takeMate')),
  };
}

export const WEAK_MULTIPV = 16;

/** Softmax over centipawn loss, with a chance of overlooking a tactic or a mate in one. */
export function chooseWeak(
  fen: string, lines: PvLine[], elo: number, rng: () => number = Math.random, bot?: Bot,
): string {
  const chess = new Chess(fen);
  const sign = chess.turn() === 'w' ? 1 : -1;
  const p = weakParams(elo);
  const mates = chess.moves({ verbose: true }).filter((m) => m.san.endsWith('#')).map(uciOf);
  if (mates.length && rng() < p.takeMate) return mates[0]!;
  let pool = lines.filter((l) => l.pv[0] && !mates.includes(l.pv[0]));
  if (!pool.length) return lines[0]?.pv[0] ?? mates[0] ?? uciOf(chess.moves({ verbose: true })[0]!);
  const score = (l: PvLine) => sign * l.cp;
  pool = [...pool].sort((a, b) => score(b) - score(a));
  // A tactic is a move far better than the alternatives.
  if (pool.length > 1 && score(pool[0]!) - score(pool[1]!) > 150 && rng() < p.missTactic) pool = pool.slice(1);
  const top = score(pool[0]!);
  const allowed = pool.filter((l) => top - score(l) <= p.maxLoss);
  const weights = allowed.map((l) => Math.exp(-(top - score(l)) / p.temperature));
  let r = rng() * weights.reduce((a, b) => a + b, 0);
  let chosen = allowed[0]!.pv[0]!;
  for (let i = 0; i < allowed.length; i++) if ((r -= weights[i]!) <= 0) { chosen = allowed[i]!.pv[0]!; break; }
  return bot ? restyle(bot.style, fen, chosen, allowed.map((l) => ({ uci: l.pv[0]!, loss: top - score(l) }))) : chosen;
}

/** Node limit above the depth-limited range, so strength does not depend on the device. */
export const STRONG_NODES = 200_000;
/**
 * The engine's own Elo setting is not on our scale: measured by self-play, its 1600 beats its 1400
 * as if 400 points stronger, its 1900 is hardly stronger than its 1600, and its 2150 only about 125
 * stronger than its 1900. Above 2150 nothing is measured. [label, setting].
 */
export const STRONG_TABLE: [number, number][] = [[1400, 1400], [1600, 1500], [1900, 1900], [2150, 2350], [2500, 2600], [3000, 3000]];

export function engineElo(elo: number): number {
  const i = STRONG_TABLE.findIndex(([label]) => label >= elo);
  if (i <= 0) return elo;
  const [a, x] = STRONG_TABLE[i - 1]!;
  const [b, y] = STRONG_TABLE[i]!;
  return Math.round(x + ((elo - a) / (b - a)) * (y - x));
}

/** Kept short so a phone still answers in about a second. */
export const STYLE_SEARCH = { depth: 10, multipv: 6, movetime: 150 };

/**
 * Two bots whose style made them play above the number on their card, by self-play over 361 and 342 games.
 * This much is taken off before they choose a move.
 */
export const TRIM: Record<string, number> = { olive: 85, anders: 55 };

/** The choice of move never depends on the clock; only `delay`, how long it appears to take, does. */
export async function botMove(
  engine: Engine, fen: string, elo: number, signal?: AbortSignal, delay = 400 + Math.random() * 800, bot?: Bot,
): Promise<string> {
  const started = Date.now();
  if (bot && elo < 1400) elo -= TRIM[bot.id] ?? 0;
  const book = bot && bookMove(bot, fen);
  let move: string;
  if (book) {
    move = book;
  } else if (elo < 1400) {
    const a = await engine.analyse(fen, { depth: weakParams(elo).depth, multipv: WEAK_MULTIPV, fresh: true, signal });
    move = chooseWeak(fen, a.lines, elo, Math.random, bot);
  } else {
    move = (await engine.analyse(fen, { nodes: STRONG_NODES, elo: engineElo(elo), fresh: true, signal })).best;
    // A second, full strength look offers moves about as good that suit the style better.
    if (bot && Math.random() < STYLES[bot.style].strong) {
      const a = await engine.analyse(fen, { ...STYLE_SEARCH, signal });
      move = restyleStrong(bot.style, fen, move, a.lines);
    }
  }
  await new Promise((r) => setTimeout(r, Math.max(0, delay - (Date.now() - started))));
  return move;
}
