import { Chess } from 'chess.js';
import { bookMove, restyle, restyleStrong, STYLES, type Bot } from './bots';
import { uciOf } from './chess';
import type { Engine, PvLine } from './engine';

export const BOT_LEVELS = Array.from({ length: 21 }, (_, i) => 400 + i * 100);
export const nearestLevel = (elo: number) => Math.min(2400, Math.max(400, Math.round(elo / 100) * 100));

interface WeakParams { depth: number; maxLoss: number; temperature: number; missTactic: number; takeMate: number }

/**
 * Set so that a bot goes wrong as often as people of its rating do, see scripts/human-check.test.ts: moves that
 * lose a pawn or more, over 336 million moves on chess.com, on its rapid scale. Interpolated between rows.
 */
export const WEAK_TABLE: [number, WeakParams][] = [
  [400, { depth: 3, maxLoss: 400, temperature: 130, missTactic: 0.2, takeMate: 0.8 }],
  [700, { depth: 4, maxLoss: 350, temperature: 112, missTactic: 0.17, takeMate: 0.9 }],
  [900, { depth: 5, maxLoss: 305, temperature: 97, missTactic: 0.145, takeMate: 0.95 }],
  [1200, { depth: 6, maxLoss: 276, temperature: 79, missTactic: 0.116, takeMate: 0.98 }],
  [1400, { depth: 6, maxLoss: 246, temperature: 66, missTactic: 0.097, takeMate: 0.985 }],
  [1600, { depth: 7, maxLoss: 228, temperature: 59, missTactic: 0.085, takeMate: 0.99 }],
  [1800, { depth: 8, maxLoss: 208, temperature: 51, missTactic: 0.068, takeMate: 0.995 }],
  [2000, { depth: 8, maxLoss: 190, temperature: 43, missTactic: 0.055, takeMate: 1 }],
  [2200, { depth: 9, maxLoss: 172, temperature: 35, missTactic: 0.044, takeMate: 1 }],
];
/**
 * Below this a bot chooses its own mistakes; from here on the engine's strength setting does. Lower down that
 * setting is uneven: what it calls 1500 loses to a 1400 of ours, and its 1900 to our 1600.
 */
export const STRONG_FROM = 2200;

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
 * The engine's own Elo setting is not on our scale, so labels are translated: [label, setting]. In about 240 games against
 * our bots of 2000 to 2150 and each other, its 2500 played like about 2100, its 2600 like 2300 and its 2760 like 2550.
 */
export const STRONG_TABLE: [number, number][] = [[2200, 2550], [2300, 2600], [2500, 2720], [2700, 2850], [3000, 3000]];

export function engineElo(elo: number): number {
  const i = STRONG_TABLE.findIndex(([e]) => e >= elo);
  if (i <= 0) return STRONG_TABLE.at(i)![1];
  const [e0, s0] = STRONG_TABLE[i - 1]!, [e1, s1] = STRONG_TABLE[i]!;
  return Math.round(s0 + ((s1 - s0) * (elo - e0)) / (e1 - e0));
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
  engine: Engine, fen: string, elo: number, signal?: AbortSignal, delay = 200 + Math.random() * 300, bot?: Bot,
): Promise<string> {
  const started = Date.now();
  if (bot && elo < STRONG_FROM) elo -= TRIM[bot.id] ?? 0;
  const book = bot && bookMove(bot, fen);
  let move: string;
  if (book) {
    move = book;
  } else if (elo < STRONG_FROM) {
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
