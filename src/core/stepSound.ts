import { moveSound, type Sound } from './sound';

/**
 * What stepping from one position of a game to another sounds like: the move stepped over, either way,
 * or one plain move when several are jumped.
 */
export function stepSound(sans: string[], from: number, to: number): Sound | null {
  if (from === to) return null;
  return Math.abs(to - from) === 1 ? moveSound(sans[Math.max(from, to) - 1] ?? '') : 'move';
}
