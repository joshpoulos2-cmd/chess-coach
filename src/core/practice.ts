import { Chess } from 'chess.js';
import { tryMove } from './chess';
import type { Engine } from './engine';
import { terminalEval } from './review';

/** How much worse than the engine's move still counts as finding a better one. */
export const FOUND_WITHIN = 50;

export async function goodEnough(engine: Pick<Engine, 'analyse'>, fen: string, uci: string, signal?: AbortSignal): Promise<boolean> {
  const after = new Chess(fen);
  if (!tryMove(after, uci)) return false;
  const best = await engine.analyse(fen, { movetime: 500, signal });
  if (uci === best.best) return true;
  const then = terminalEval(after.fen()) ?? await engine.analyse(after.fen(), { movetime: 500, signal });
  return (best.cp - then.cp) * (fen.split(' ')[1] === 'w' ? 1 : -1) <= FOUND_WITHIN;
}

/** A fixed number in [0, 1) for a date, so the daily puzzle is picked by the day. */
export function dayFraction(date: string): number {
  let h = 2166136261;
  for (const c of date) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
  return (h >>> 0) / 2 ** 32;
}

export const STREAK_STEP = 40;
export const streakTarget = (puzzleElo: number, solved: number) =>
  Math.max(400, Math.min(600, puzzleElo - 400)) + solved * STREAK_STEP;

export const SQUARES = [...'abcdefgh'].flatMap((f) => [...'12345678'].map((r) => f + r));
export function nextSquare(previous: string, rng: () => number = Math.random): string {
  const pool = SQUARES.filter((s) => s !== previous);
  return pool[Math.floor(rng() * pool.length)]!;
}

