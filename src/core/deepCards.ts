import { isError } from './classify';
import type { Tx } from './store';
import type { Card, GameReview } from './types';

/**
 * A deeper review can disagree with the cards an earlier one made. A card for a move no longer
 * graded a mistake is removed; the rest take the new answer and note. Schedules are kept.
 */
export function reviseCards(tx: Tx, gameId: string, review: GameReview, fresh: Card[]) {
  const prefix = `m:${gameId}:`;
  for (const card of Object.values(tx.data.cards)) {
    if (!card.id.startsWith(prefix) || card.data.kind !== 'mistake') continue;
    const move = review.moves[Number(card.id.slice(prefix.length))];
    if (!move || !isError(move.cls)) { tx.uncard(card.id); continue; }
    const next = fresh.find((c) => c.id === card.id);
    const data = next?.data.kind === 'mistake' ? next.data : { ...card.data, note: move.note };
    tx.card({ ...card, data });
  }
}
