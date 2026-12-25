import type { Puzzle, PuzzleSet, SetPass } from './types';

export const SET_LIMIT = 5;
const PASSES_KEPT = 10;

export const newSet = (id: string, theme: string, puzzles: Puzzle[]): PuzzleSet => ({ id, theme, puzzles, passes: [] });

export const addPass = (set: PuzzleSet, pass: SetPass): PuzzleSet => ({ ...set, passes: [...set.passes, pass].slice(-PASSES_KEPT) });

export function clock(ms: number): string {
  const s = Math.round(ms / 1000);
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
}

/** The latest pass against the one before it, in plain words. */
export function compare(passes: SetPass[]): string {
  const now = passes.at(-1);
  const before = passes.at(-2);
  if (!now) return '';
  if (!before) return 'First timed pass. Run it again to beat it.';
  const s = Math.round((before.ms - now.ms) / 1000);
  const time = s === 0 ? 'The same time' : `${Math.abs(s)} ${Math.abs(s) === 1 ? 'second' : 'seconds'} ${s > 0 ? 'faster' : 'slower'}`;
  const n = now.ok - before.ok;
  return `${time} ${s === 0 ? 'as' : 'than'} last time, ${n === 0 ? 'with the same number right' : `with ${Math.abs(n)} ${n > 0 ? 'more' : 'fewer'} right`}.`;
}
