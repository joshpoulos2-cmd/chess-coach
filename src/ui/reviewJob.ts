/**
 * The review of the game just finished. The result card starts it so accuracy can appear there, and
 * the review screen picks the same run up. Nothing is saved until the review is opened.
 */
import { store } from '../app';
import { replay } from '../core/chess';
import { isBook, loadEco } from '../core/eco';
import { getEngine } from '../core/engine';
import { acceptedMoves, analyseGame, biggestMistakes } from '../core/review';
import { storeReview } from '../core/saveReview';
import { newCard } from '../core/srs';
import type { Card, Game, GameReview } from '../core/types';
import { yours } from '../core/yours';

export async function analyseOnly(game: Game, progress: (f: number) => void, signal: AbortSignal, deepMs?: number) {
  const eco = await loadEco();
  return analyseGame(getEngine(), game.startFen, game.moves, (k) => isBook(eco, k),
    (done, total) => progress((done / total) * 0.92), signal, { deepMs, tries: game.tries });
}

/** Saves the review and turns the biggest mistakes into review cards. */
export async function saveReview(game: Game, review: GameReview, progress: (f: number) => void, signal: AbortSignal) {
  const engine = getEngine();
  const eco = await loadEco();
  const { fens } = replay(game.startFen, game.moves);
  const cards: Card[] = [];
  // Nobody's mistakes become your cards unless the game was yours.
  const worst = yours(game) ? biggestMistakes(review, game.startFen, game.userColor) : [];
  for (const [n, i] of worst.entries()) {
    const move = review.moves[i]!;
    const accept = await acceptedMoves(engine, fens[i]!, signal);
    if (!accept.length) continue;
    const best = accept[0]!;
    cards.push(newCard(`m:${game.id}:${i}`, { kind: 'mistake', fen: fens[i]!, accept, best, note: move.note, gameId: game.id }));
    progress(0.92 + (0.08 * (n + 1)) / worst.length);
  }
  await storeReview(store, game, review, eco, cards);
}

export interface Job {
  id: string;
  abort: AbortController;
  progress: number;
  listen: ((f: number) => void) | null;
  done: Promise<GameReview>;
}
let job: Job | null = null;

export function reviewJob(game: Game): Job {
  if (job?.id === game.id && !job.abort.signal.aborted) return job;
  dropReview();
  const abort = new AbortController();
  const next = { id: game.id, abort, progress: 0, listen: null } as unknown as Job;
  next.done = analyseOnly(game, (f) => { next.progress = f; next.listen?.(f); }, abort.signal);
  next.done.catch(() => { if (job === next) job = null; });
  return (job = next);
}

/** The engine is needed elsewhere: stop. */
export function dropReview() {
  job?.abort.abort();
  job = null;
}
