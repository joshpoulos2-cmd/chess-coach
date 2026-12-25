import patterns, { type Pattern } from '#patterns';
import { Chess } from 'chess.js';
import { tryMove } from './chess';
import { today } from './record';
import { autoGrade, newCard, review, type Attempt } from './srs';
import type { Store } from './store';
import type { AppData } from './types';

export const patternCard = (id: string) => `m:${id}`;
export const findPattern = (id: string) => patterns.find((p) => p.id === id);
export const mateIn = (p: Pattern) => Math.ceil(p.line.length / 2);

export interface Played { fen: string; from: string; to: string; /** Line moves made, replies included. */ ply: number; solved: boolean }

/**
 * Tries the solver's move at `ply`. A right move is the next one in the line, any listed first move,
 * or any move that mates. Null when it is wrong.
 */
export function tryPattern(p: Pattern, fen: string, ply: number, uci: string): Played | null {
  const c = new Chess(fen);
  const m = tryMove(c, uci);
  if (!m) return null;
  const mates = c.isCheckmate();
  const onLine = uci === p.line[ply];
  // Another listed first move has no prepared replies, so it ends the exercise.
  const other = !onLine && ply === 0 && p.best.includes(uci);
  if (!onLine && !mates && !other) return null;
  const next = ply + 1;
  return { fen: c.fen(), from: m.from, to: m.to, ply: next, solved: mates || other || next >= p.line.length };
}

export type PatternState = 'new' | 'learning' | 'known';
export function patternState(data: AppData, id: string): PatternState {
  const c = data.cards[patternCard(id)];
  return !c ? 'new' : c.fsrs.stability >= 7 ? 'known' : 'learning';
}

/** What to train next: due ones first, then new ones from your level upwards, then easier new ones. */
export function patternQueue(data: AppData, level: number, size = 8, list = patterns, now = Date.now()): Pattern[] {
  const due = list.filter((p) => (data.cards[patternCard(p.id)]?.fsrs.due ?? Infinity) <= now);
  const fresh = list.filter((p) => !data.cards[patternCard(p.id)])
    .sort((a, b) => Number(a.level < level) - Number(b.level < level) || a.level - b.level);
  return [...due, ...fresh].slice(0, size);
}

/** Schedules the pattern. An early clean repeat leaves the date alone. */
export function recordPattern(store: Store, id: string, attempt: Attempt) {
  return store.commit((tx) => {
    const key = patternCard(id);
    const old = tx.data.cards[key];
    if (old && old.fsrs.due > Date.now() && !attempt.wrong && !attempt.hint) return;
    tx.card(review(old ?? newCard(key, { kind: 'pattern', patternId: id }), autoGrade(attempt)));
    today(tx.profile).reviews++;
  });
}
