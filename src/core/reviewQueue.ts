// "Review all my games": one game after another, newest first, in the engine's spare time.
import { isBook, loadEco } from './eco';
import type { Engine } from './engine';
import { analyseGame } from './review';
import { storeReview } from './saveReview';
import type { Store } from './store';
import type { Game } from './types';
import { yours } from './yours';

export const waitingGames = (games: Record<string, Game>) =>
  Object.values(games).filter((g) => !g.review && yours(g) && g.moves.length > 1).sort((a, b) => b.t - a.t);

/** A game on the board comes first: the queue stands still on the game screens (not on "#/games"). */
export const playing = (hash: string) => /^#\/(game|friend\/play)(\/|$)/.test(hash);

export interface Queue {
  /** How far through the game in hand, 0 to 1. */
  part: number;
  running: boolean;
  /** Set when the engine keeps failing and the work has stopped. */
  error: string;
}

export function reviewQueue(
  store: Store, engine: () => Engine, held: () => boolean = () => false,
  eco: typeof loadEco = loadEco, analyse: typeof analyseGame = analyseGame,
) {
  let state: Queue = { part: 0, running: false, error: '' };
  let abort: AbortController | null = null;
  /** Games that would not review, left alone until the app is opened again. */
  const failed = new Set<string>();
  const listeners = new Set<() => void>();
  const set = (next: Partial<Queue>) => { state = { ...state, ...next }; for (const f of listeners) f(); };
  const waiting = () => waitingGames(store.data.games).filter((g) => !failed.has(g.id));

  async function work(signal: AbortSignal) {
    const e = engine();
    e.hold = held;
    const book = await eco();
    let inARow = 0;
    while (!signal.aborted && store.data.profile.reviewAll?.on) {
      const game = waiting()[0];
      if (!game) break;
      set({ part: 0 });
      try {
        const review = await analyse(e, game.startFen, game.moves, (k) => isBook(book, k),
          (done, total) => set({ part: done / total }), signal, { background: true });
        inARow = 0;
        // No cards here: a long run would flood the reviews. "Learn from my mistakes" adds them.
        await storeReview(store, game, review, book, [], { background: true, also: (tx) => {
          const all = tx.profile.reviewAll;
          if (all && tx.data.games[game.id]) tx.profile.reviewAll = { ...all, done: all.done + 1, total: all.done + 1 + waiting().length };
        } });
      } catch (err) {
        if (signal.aborted) return;
        failed.add(game.id);
        if (++inARow >= 3) { set({ error: (err as Error).message }); break; }
      }
    }
    if (signal.aborted) return;
    await store.commit((tx) => {
      const all = tx.profile.reviewAll;
      if (all) tx.profile.reviewAll = { ...all, on: false };
    });
  }

  /** Picks the work up again if it was on; does nothing when it is off or already going. */
  function resume() {
    if (abort || !store.data.profile.reviewAll?.on) return;
    const mine = (abort = new AbortController());
    set({ running: true, error: '' });
    void work(mine.signal)
      .catch((err: Error) => set({ error: err.message }))
      .finally(() => { if (abort === mine) { abort = null; set({ running: false, part: 0 }); } });
  }

  return {
    resume,
    start() {
      failed.clear();
      const left = waitingGames(store.data.games).length;
      void store.commit((tx) => {
        const old = tx.profile.reviewAll;
        // Carrying on after a pause keeps the count; a finished run starts again from nought.
        const done = old && old.done < old.total ? old.done : 0;
        tx.profile.reviewAll = { on: true, done, total: done + left };
      });
      resume();
    },
    pause() {
      abort?.abort();
      abort = null;
      void store.commit((tx) => { if (tx.profile.reviewAll) tx.profile.reviewAll = { ...tx.profile.reviewAll, on: false }; });
      set({ running: false, part: 0 });
    },
    state: () => state,
    subscribe(fn: () => void) { listeners.add(fn); return () => void listeners.delete(fn); },
  };
}
