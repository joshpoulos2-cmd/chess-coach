/**
 * A run that survives iOS closing the app: Puzzle Streak or Puzzle Rush (lesson units are kept
 * in the profile, see core/begun). Throwaway state, not progress, so it is in no profile, backup or database. One of each kind, in localStorage, for 12 hours.
 * Whatever cannot be read or written is simply not there: the run then starts afresh.
 */
import { replay } from './chess';
import { forget, keep, mine } from './owner';
import type { Puzzle } from './types';

export type Kind = 'streak' | 'rush';
export const KEPT_MS = 12 * 3_600_000;
export const runKey = (kind: Kind) => `chess-coach-run-${kind}`;

export function dropRun(kind: Kind) {
  try { forget(runKey(kind)); } catch { /* blocked */ }
}
export const dropRuns = () => (['streak', 'rush'] as const).forEach(dropRun);

function saveRun(kind: Kind, run: object, now = Date.now()) {
  try {
    const text = JSON.stringify({ ...run, t: now });
    keep(runKey(kind), text);
  } catch {
    // Full: an older state left here could be answered a second time.
    dropRun(kind);
  }
}

type Obj = Record<string, unknown>;
const isObj = (v: unknown): v is Obj => typeof v === 'object' && v !== null && !Array.isArray(v);
const whole = (v: unknown): v is number => Number.isInteger(v) && (v as number) >= 0;

function readRun(kind: Kind, now: number): Obj | null {
  try {
    // A copy that has been left behind has no say in what is going on.
    if (!mine()) return null;
    const v: unknown = JSON.parse(localStorage.getItem(runKey(kind)) ?? 'null');
    return isObj(v) && typeof v.t === 'number' && now - v.t <= KEPT_MS ? v : null;
  } catch { return null; }
}

/* Puzzle runs. */

export interface StreakRun {
  score: number;
  skipped: boolean;
  missed: boolean;
  /** The best when the run began. Absent in a run saved by an older version. */
  before?: number;
  /** The one on the board. Null between puzzles. */
  puzzle: Puzzle | null;
  misses: Puzzle[];
}

export interface RushRun {
  minutes: 3 | 5;
  /** When the clock stops, by the wall. */
  end: number;
  score: number;
  strikes: number;
  puzzle: Puzzle | null;
  misses: Puzzle[];
}

function isPuzzle(v: unknown): v is Puzzle {
  if (!isObj(v) || typeof v.id !== 'string' || typeof v.fen !== 'string' || typeof v.rating !== 'number'
    || !Array.isArray(v.themes) || !v.themes.every((x) => typeof x === 'string')
    || !Array.isArray(v.moves) || v.moves.length < 2 || !v.moves.every((x) => typeof x === 'string')) return false;
  try {
    return replay(v.fen, v.moves as string[]).fens.length === v.moves.length + 1;
  } catch { return false; }
}
const goodPuzzles = (v: Obj) => (v.puzzle === null || isPuzzle(v.puzzle)) && Array.isArray(v.misses) && v.misses.every(isPuzzle);

export const saveStreak = (run: StreakRun, now = Date.now()) => saveRun('streak', run, now);
export function readStreak(now = Date.now()): StreakRun | null {
  const v = readRun('streak', now);
  return v && whole(v.score) && typeof v.skipped === 'boolean' && typeof v.missed === 'boolean' && goodPuzzles(v)
    ? v as unknown as StreakRun : null;
}

export const saveRush = (run: RushRun, now = Date.now()) => saveRun('rush', run, now);
export function readRush(now = Date.now()): RushRun | null {
  const v = readRun('rush', now);
  return v && (v.minutes === 3 || v.minutes === 5) && typeof v.end === 'number' && v.end - now <= v.minutes * 60_000
    && whole(v.score) && whole(v.strikes) && goodPuzzles(v) ? v as unknown as RushRun : null;
}
