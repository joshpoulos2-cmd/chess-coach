// Practice on one pattern comes in sets, so that it has an end. The place is kept with other things left part way.
import { pause, pausedAt, unpause } from './paused';
import type { Store } from './store';
import type { Profile } from './types';

export const SET_SIZE = 10;
const DAY = 86_400_000;

/** `results` holds one answer for each puzzle recorded: right first time or not. */
export interface PatternSet { of: number; results: boolean[]; harder: boolean }

const keyOf = (theme: string) => `set:${theme}`;

/** The set under way, or null where there is none from the last day. */
export function keptSet(p: Profile, theme: string, now = Date.now()): PatternSet | null {
  const at = pausedAt(p, keyOf(theme));
  if (!at?.asked || now - at.t > DAY) return null;
  return { of: at.asked, results: at.moves.map((r) => r === '1'), harder: !!at.harder };
}

/** A new set: what today's plan has left of this pattern, else ten. */
export function newSet(p: Profile, theme: string, today: string, harder = false): PatternSet {
  const step = p.plan?.date === today ? p.plan.steps.find((s) => s.kind === 'puzzles' && s.ref === theme && s.done < s.target) : undefined;
  return { of: step ? step.target - step.done : SET_SIZE, results: [], harder };
}

export const keepSet = (store: Store, theme: string, set: PatternSet, now = Date.now()) => pause(store, keyOf(theme), {
  fen: '', moves: set.results.map((r) => (r ? '1' : '0')), n: set.results.length, asked: set.of, ...(set.harder ? { harder: true } : {}),
}, now);

export const forgetSet = (store: Store, theme: string) => unpause(store, keyOf(theme));

export function setScore(results: boolean[]) {
  let run = 0, best = 0;
  for (const r of results) { run = r ? run + 1 : 0; best = Math.max(best, run); }
  return { right: results.filter(Boolean).length, best };
}

/** Eight in ten, or the same share of a shorter set. */
export const knowsIt = (set: PatternSet) => setScore(set.results).right * 10 >= set.of * 8;
