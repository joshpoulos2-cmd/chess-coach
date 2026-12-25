import { CLASS_NAME, isError } from './classify';
import { parseControl } from './clock';
import type { Game, GameReview } from './types';

export const QUICK = 3;

/**
 * Seconds spent on each half move, worked out from the clock after it. null where it cannot be
 * known; the whole result is null when the game has no usable clock.
 */
export function timeSpent(g: Game): (number | null)[] | null {
  const control = g.control ? parseControl(g.control) : null;
  const clocks = g.clocks;
  if (!control || !clocks || !g.moves.length || clocks.length !== g.moves.length) return null;
  const out = clocks.map((now, i) => {
    const before = i >= 2 ? clocks[i - 2]! : control.base;
    // A clock that did not move at all is a free or untimed move: the time is unknown.
    if (now === before) return null;
    return Math.max(0, Math.round((before + control.inc - now) * 10) / 10);
  });
  return out.some((s) => s !== null) ? out : null;
}

export function duration(s: number): string {
  if (s < 10) return `${Math.round(s * 10) / 10} s`;
  if (s < 60) return `${Math.round(s)} s`;
  const t = Math.round(s);
  return `${Math.floor(t / 60)} min${t % 60 ? ` ${t % 60} s` : ''}`;
}
export const shortTime = (s: number) => (s < 60 ? duration(s).replace(' ', '') : `${Math.floor(Math.round(s) / 60)}:${String(Math.round(s) % 60).padStart(2, '0')}`);

export interface TimeFacts {
  /** Your timed moves. */
  timed: number;
  /** Half moves (0 based) you played in under three seconds. */
  quick: number[];
  quickErrors: number[];
  longest: number;
}

export function timeFacts(g: Game, review: GameReview, spent: (number | null)[]): TimeFacts | null {
  const first = g.startFen.split(' ')[1] === 'b' ? 1 : 0;
  const me = g.userColor === 'white' ? 0 : 1;
  const mine = spent.flatMap((s, i) => (s !== null && (i + first) % 2 === me && review.moves[i] ? [i] : []));
  if (!mine.length) return null;
  const quick = mine.filter((i) => spent[i]! < QUICK);
  return {
    timed: mine.length,
    quick,
    quickErrors: quick.filter((i) => isError(review.moves[i]!.cls)),
    longest: mine.reduce((a, b) => (spent[b]! > spent[a]! ? b : a)),
  };
}

export function quickSentence(f: TimeFacts): string {
  const n = f.quick.length;
  const e = f.quickErrors.length;
  if (!n) return `You took ${QUICK} seconds or more on every timed move.`;
  const head = `You played ${n} of your ${f.timed} timed ${f.timed === 1 ? 'move' : 'moves'} in under ${QUICK} seconds.`;
  if (!e) return `${head} ${n === 1 ? 'It was not' : 'None of them was'} a mistake.`;
  return `${head} ${e === n ? (n === 1 ? 'It was' : 'All of them were') : `${e} of them ${e === 1 ? 'was' : 'were'}`} ${e === 1 ? 'a mistake' : 'mistakes'}.`;
}

/** `label` is the move as written, such as "12. Nf3". */
export function longestSentence(review: GameReview, spent: (number | null)[], i: number, label: string): string {
  const m = review.moves[i]!;
  const head = `Your longest think was ${duration(spent[i]!)}, on ${label}.`;
  if (m.cls === 'book') return `${head} It is a book move.`;
  const better = m.uci !== m.best && m.bestSan ? ` The engine preferred ${m.bestSan}.` : '';
  const grade = `The review's grade for it: ${CLASS_NAME[m.cls].toLowerCase()}.`;
  return `${head} ${grade}${isError(m.cls) || m.cls === 'inaccuracy' ? better : ''}`;
}
