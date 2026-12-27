import { Chess } from 'chess.js';
import { posKey, uciOf } from './chess';
import { clearedBy } from './course';
import { bumpPlan } from './daily';
import { today } from './record';
import { newCard, Rating, review } from './srs';
import type { Store } from './store';
import { crownKey, unitCrowns, unitsIn, type Track } from './tracks';

export interface Missed { fen: string; accept: string[]; main: string; why: string; ask: string }

/** A position missed in a track comes back in spaced review. Any mate there counts as right. */
export function recordTrackMiss(store: Store, trackId: string, m: Missed) {
  return store.commit((tx) => {
    const openingId = `track:${trackId}`;
    const id = `o:${openingId}:${posKey(m.fen)}`;
    if (tx.data.cards[id]) return;
    const mates = new Chess(m.fen).moves({ verbose: true }).filter((x) => x.san.endsWith('#')).map((x) => uciOf(x));
    tx.card(review(newCard(id, {
      kind: 'opening', openingId, fen: m.fen, accept: [...new Set([...m.accept, ...mates])], main: m.main, comment: m.why, ask: m.ask,
    }), Rating.Again));
  });
}

/** Crowns after a unit: 1 learned, 2 recalled, 3 without a slip. A test clears the units before it too. */
export function recordTrackUnit(
  store: Store, track: Track, n: number, mode: 'learn' | 'practise' | 'check', r: { asked: number; right: number },
) {
  return store.commit((tx) => {
    const p = tx.profile;
    const all = unitsIn(track);
    const set = (unitId: string, c: number, t: number) => {
      p.units = { ...p.units, [crownKey(unitId)]: { c: Math.max(c, unitCrowns(p, unitId)), t } };
    };
    // Units cleared by the test get no time, so "Continue" stays with what you actually did.
    if (mode === 'check') for (const u of clearedBy(p, track, n).slice(0, -1)) set(u.unit.id, 1, p.units?.[crownKey(u.unit.id)]?.t ?? 0);
    const id = all[n]!.unit.id;
    const accuracy = r.asked ? r.right / r.asked : 1;
    const had = unitCrowns(p, id);
    const earned = mode !== 'practise' ? 1 : accuracy >= 1 ? 3 : accuracy >= 0.8 ? 2 : 1;
    set(id, mode === 'practise' ? Math.min(had + 1, earned) : earned, Date.now());
    today(p).lessons++;
    bumpPlan(p, 'unit');
  });
}
