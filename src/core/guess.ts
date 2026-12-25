import { posKey } from './chess';
import { winPercent } from './classify';
import type { Eco } from './eco';

/** "Guess the move": where the guessing starts and what a guess is worth. */

export const MAX_POINTS = 3;

/**
 * The first ply to guess: after the last known opening position, but at least after three moves
 * each and at most after twelve. Always leaves something to guess.
 */
export function startPly(eco: Eco, fens: string[]): number {
  let book = 0;
  for (let i = 1; i < Math.min(fens.length, 25); i++) if (eco[posKey(fens[i]!)]) book = i;
  const moves = fens.length - 1;
  return Math.max(0, Math.min(Math.max(6, book), moves - 4));
}

export interface Guess {
  /** Centipawns for the mover: the engine's best, then after the game's move and after yours. */
  best: number; game: number; yours: number;
  same: boolean;
}

/** Winning chances lost against the engine's best move. */
export const lost = (best: number, cp: number) => Math.max(0, winPercent(best) - winPercent(cp));

/**
 * Three points for a move as good as the engine's best, or the game move when that was nearly as
 * good. Two for a move no worse than the game's, one for a playable move.
 */
export function guessPoints({ best, game, yours, same }: Guess): number {
  const drop = same ? lost(best, game) : lost(best, yours);
  if (drop <= 2 || (same && drop <= 5)) return 3;
  if (drop <= 5 || (same && drop <= 10)) return 2;
  if (drop <= 10) return winPercent(yours) >= winPercent(game) - 2 ? 2 : 1;
  return 0;
}

export const percent = (points: number, moves: number) => (moves ? Math.round((100 * points) / (moves * MAX_POINTS)) : 0);
export const bestKey = (gameId: string, side: 'white' | 'black') => `guess:${gameId}:${side}`;
