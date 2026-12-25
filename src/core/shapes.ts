import type { Shape } from './study';
import type { Color } from './types';

/** Drawing the same shape again removes it; in another colour it is recoloured. */
export function toggle(list: Shape[], s: Shape): Shape[] {
  const old = list.find((x) => x.from === s.from && x.to === s.to);
  const rest = list.filter((x) => x !== old);
  return old?.color === s.color ? rest : [...rest, s];
}

/** The square under a point, given as fractions of the board from its top left. */
export function squareAt(x: number, y: number, orientation: Color): string | null {
  if (x < 0 || y < 0 || x >= 1 || y >= 1) return null;
  const col = Math.floor(x * 8);
  const row = Math.floor(y * 8);
  return orientation === 'white' ? `${'abcdefgh'[col]}${8 - row}` : `${'hgfedcba'[col]}${row + 1}`;
}
