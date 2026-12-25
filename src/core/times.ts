import type { CurrentGame } from './types';

/**
 * The clock history with the move now being made added. Moves that came with the game
 * (an opening line) count as a full clock.
 */
export function addTime(game: CurrentGame, leftMs: number): number[] {
  const ply = game.moves.length;
  const times = (game.times ?? []).slice(0, ply);
  while (times.length < ply) times.push(game.clock!.base / 1000);
  return [...times, Math.round(leftMs / 100) / 10];
}
