import type { Opening } from '#openings';
import { go } from '../app';
import { nearestLevel } from './bot';
import { linesOf } from './path';
import { abandonGame, newId } from './record';
import type { Store } from './store';
import { START_FEN } from './chess';

/** Starts an unrated game a few moves into the opening, against an opponent near your rating. */
export function startPlayIt(store: Store, o: Opening) {
  const line = linesOf(o)[0] ?? [];
  const moves = line.slice(0, 2).map((m) => m.uci);
  const current = store.data.current;
  // A rated game under way is never thrown away from here.
  if (current?.rated) return go('/play');
  void (async () => {
    if (current) await abandonGame(store);
    await store.commit((tx) => tx.current({
      id: newId(), startedAt: Date.now(), userColor: o.side, botElo: nearestLevel(tx.profile.elo.play), book: o.id, coach: false, rated: false,
      startFen: START_FEN, moves, from: moves.length,
    }));
    go('/game');
  })();
}

