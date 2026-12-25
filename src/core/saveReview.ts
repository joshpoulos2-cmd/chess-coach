import { replay } from './chess';
import { reviseCards } from './deepCards';
import { openingName, type loadEco } from './eco';
import type { Store, Tx } from './store';
import type { Card, Game, GameReview } from './types';

/**
 * The one way a review is written down, from the review screens and the background queue alike.
 * `background` work never brings back a removed game. A deep review is never replaced by a quick
 * one, and a deep one revises the cards an earlier review made.
 */
export function storeReview(
  store: Store, game: Game, review: GameReview, eco: Awaited<ReturnType<typeof loadEco>>, cards: Card[] = [],
  { background = false, also }: { background?: boolean; also?: (tx: Tx) => void } = {},
) {
  const opening = openingName(eco, replay(game.startFen, game.moves).fens);
  return store.commit((tx) => {
    const now = tx.data.games[game.id];
    if (!now && background) return;
    const keep = now?.review && !review.deep && (background || now.review.deep);
    if (!keep) tx.game({ ...(now ?? game), review, ...(opening ? { opening } : {}) });
    for (const c of cards) if (!tx.data.cards[c.id]) tx.card(c);
    if (review.deep) reviseCards(tx, game.id, review, cards);
    also?.(tx);
  });
}
