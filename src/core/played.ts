// How strongly one game was played, as a rating.
import { winPercent } from './classify';
import type { GameReview, Tried } from './types';

/**
 * Measured by scripts/game-rating.test.ts: bots of known strength, matched to people's error rates, played each other
 * and this app's review graded them, 132 sides from 600 to 2100. What told their level best was the square root of the winning chances a move gave
 * away, averaged over the moves made while the game was still open. Still, one game of 30 such moves misses a player's
 * level by ALONE points, so it is weighed against the rating the player came with.
 */
export const FIT = { zero: 2.486, per: 0.000545 };
const ALONE = 580;
const MOVES = 30;
/** How far from their usual level one game is allowed to speak: wide, since the figure is about the game. */
const FORM = 450;
/** Fewer open moves than this say nothing. */
export const ENOUGH = 8;
const FURTHEST = 600;

const open = (cp: number) => { const w = winPercent(cp); return w > 8 && w < 92; };

/**
 * `rating` is what the player came with and `rd` how unsure that was. A move taken back counts as it was first
 * played, and a move the app had shown does not count at all. Null when too little was still open to judge.
 */
export function playedLike({ review, fens, side, rating, rd = 0, helped = [] }: {
  review: GameReview; fens: string[]; side: 'w' | 'b'; rating: number; rd?: number; helped?: string[];
}): number | null {
  const first = new Map<string, Tried>();
  for (const t of review.tries ?? []) if (t.fen.split(' ')[1] === side && !first.has(t.fen)) first.set(t.fen, t);
  const lost: number[] = [];
  const count = (fen: string, cp: number, drop: number) => { if (!helped.includes(fen) && open(cp)) lost.push(drop); };
  review.moves.forEach((m, i) => {
    const fen = fens[i]!;
    if (fen.split(' ')[1] !== side) return;
    const t = first.get(fen);
    first.delete(fen);
    count(fen, review.evals[i]!.cp, t ? t.drop : m.drop);
  });
  // Moves taken back together with the ones before them.
  for (const t of first.values()) count(t.fen, t.cp, t.drop);
  if (lost.length < ENOUGH) return null;
  const mean = lost.reduce((s, d) => s + Math.sqrt(Math.max(0, d)), 0) / lost.length;
  const alone = Math.max(200, Math.min(2800, (FIT.zero - mean) / FIT.per));
  const own = FORM ** 2 + rd ** 2;
  const weight = own / (own + (ALONE ** 2 * MOVES) / lost.length);
  const off = Math.max(-FURTHEST, Math.min(FURTHEST, weight * (alone - rating)));
  return Math.max(100, Math.round((rating + off) / 50) * 50);
}
