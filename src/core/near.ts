import type { Pieces } from 'chessground/types';

/** More squares than this change only when the board turns to another position, not when a move or two is made. */
const MOVES_APART = 8;

/** Whether one position follows from the other by a move or two, either way, so that sliding makes sense. */
export function near(now: Pieces, next: Pieces): boolean {
  let apart = 0;
  for (const key of new Set([...now.keys(), ...next.keys()])) {
    const a = now.get(key), b = next.get(key);
    if (a?.role !== b?.role || a?.color !== b?.color) apart++;
  }
  return apart <= MOVES_APART && Math.abs(now.size - next.size) <= 2;
}
