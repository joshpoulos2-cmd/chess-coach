/**
 * A run that survives iOS closing the app: a lesson unit, Puzzle Streak or Puzzle Rush. Throwaway state, not
 * progress, so it is in no profile, backup or database. One of each kind, in localStorage, for 12 hours.
 * Whatever cannot be read or written is simply not there: the run then starts afresh.
 */
import type { Bite, BuildOptions } from './bites';
import { replay } from './chess';
import { forget, keep, mine } from './owner';
import type { Puzzle } from './types';

export type Kind = 'lesson' | 'streak' | 'rush';
export type Mode = BuildOptions['mode'];
export const KEPT_MS = 12 * 3_600_000;
export const runKey = (kind: Kind) => `chess-coach-run-${kind}`;

export function dropRun(kind: Kind) {
  try { forget(runKey(kind)); } catch { /* blocked */ }
}
export const dropRuns = () => (['lesson', 'streak', 'rush'] as const).forEach(dropRun);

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
const isMode = (v: unknown): v is Mode => v === 'learn' || v === 'practise' || v === 'check';

function readRun(kind: Kind, now: number): Obj | null {
  try {
    // A copy that has been left behind has no say in what is going on.
    if (!mine()) return null;
    const v: unknown = JSON.parse(localStorage.getItem(runKey(kind)) ?? 'null');
    return isObj(v) && typeof v.t === 'number' && now - v.t <= KEPT_MS ? v : null;
  } catch { return null; }
}

/* Lesson units. */

/** Where a queue of bites stands. */
export interface Progress {
  /** Ids of the missed bites waiting at the end, as they were added. */
  again: string[];
  index: number;
  cleared: number;
  tally: { asked: number; right: number; run: number; combo: number; ms: number; moves: number };
  /** The bite already scored, so that answering it once more does not count. */
  counted: string;
  /** Wrong tries in the line now on the board. */
  slips: number;
  /** Misses in the speed round or the setup now on the board. */
  misses: number;
  /** Speed round positions already answered. */
  sub: number;
}

export interface Lesson {
  mode: Mode;
  bites: Bite[];
  from: Progress | null;
  save: (p: Progress) => void;
}

/** The same numbers again for the same seed. */
export function seeded(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Tells whether a rebuilt queue is the one that was saved. */
function print(bites: Bite[]) {
  let h = 2166136261;
  for (const c of JSON.stringify(bites)) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
  return h >>> 0;
}

function progress(v: unknown, bites: Bite[]): Progress | null {
  if (!isObj(v) || !isObj(v.tally) || !Array.isArray(v.again) || typeof v.counted !== 'string') return null;
  const t = v.tally;
  if (![v.index, v.cleared, v.slips, v.misses, v.sub, t.asked, t.right, t.run, t.combo, t.moves].every(whole)
    || typeof t.ms !== 'number' || !(t.ms >= 0)) return null;
  const ids = new Set(bites.map((b) => `${b.id}~`));
  if (!v.again.every((id) => typeof id === 'string' && ids.has(id))) return null;
  const length = bites.length + v.again.length;
  return (v.index as number) < length && (v.cleared as number) <= bites.length ? v as unknown as Progress : null;
}

/**
 * The queue for a unit: the one that was under way, rebuilt from its seed, or a new one. `unit` names the unit
 * and whether this is its test.
 */
export function openLesson(
  unit: string, mode: Mode, build: (mode: Mode, rng: () => number) => Bite[],
  now = Date.now(), fresh = Math.floor(Math.random() * 4294967296),
): Lesson {
  const make = (mode: Mode, seed: number, bites: Bite[], from: Progress | null): Lesson => {
    const made = print(bites);
    return { mode, bites, from, save: (p) => saveRun('lesson', { unit, mode, seed, print: made, at: p }) };
  };
  const v = readRun('lesson', now);
  if (v && v.unit === unit && isMode(v.mode) && whole(v.seed)) {
    const bites = build(v.mode, seeded(v.seed));
    const from = v.print === print(bites) ? progress(v.at, bites) : null;
    if (from) return make(v.mode, v.seed, bites, from);
  }
  return make(mode, fresh, build(mode, seeded(fresh)), null);
}

/* Puzzle runs. */

export interface StreakRun {
  score: number;
  skipped: boolean;
  missed: boolean;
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
