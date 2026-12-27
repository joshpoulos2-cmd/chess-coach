// What Home shows and More flags, worked out from the data alone.
import { sameSlot } from './daily';
import { dueCards } from './srs';
import { dayKey } from './stats';
import { yours } from './yours';
import type { AppData, Game, PlanStep, StepKind } from './types';

const DAY = 86_400_000;

/** A backup is due when there is real progress and none has been saved for a week, or three days after starting. */
export const backupDue = (data: AppData, now = Date.now()) => {
  const { lastBackup, created } = data.profile;
  return data.log.length >= 20 && now - (lastBackup || created) > (lastBackup ? 7 : 3) * DAY;
};

/** "Later" on Home's card puts it away for three days. The dot on More stays. */
export const BACKUP_LATER = 3 * DAY;
export const backupCardDue = (data: AppData, now = Date.now()) => backupDue(data, now) && now >= (data.profile.backupLater ?? 0);

/** Your newest game with more than a first move. */
export function newestGame(games: Record<string, Game>): Game | null {
  let last: Game | null = null;
  for (const g of Object.values(games).filter(yours)) if (!last || g.t > last.t) last = g;
  return last && last.moves.length > 1 ? last : null;
}

/** Your newest game, if it has not been reviewed. */
export function unreviewedLast(games: Record<string, Game>): Game | null {
  const last = newestGame(games);
  return last && !last.review ? last : null;
}

export type CardId = 'resume' | 'lesson' | 'puzzles' | 'play' | 'last' | 'reviews' | 'daily';
export interface HomeCard { id: CardId; done: boolean; step?: PlanStep }

/**
 * At most five cards, in the order the green button works through them: a game to resume, the next
 * lesson, puzzles, a game, your last game, and reviews or else the daily puzzle.
 */
export function homeCards(data: AppData, now = Date.now()): { cards: HomeCard[]; done: number; total: number } {
  const p = data.profile;
  const steps = p.plan?.date === dayKey(now) ? p.plan.steps : [];
  const of = (kind: StepKind) => steps.find((s) => sameSlot(s.kind, kind));
  const full = (s?: PlanStep) => !!s && s.done >= s.target;
  const due = dueCards(data.cards, now).length;
  // Reviews with nothing left to review are finished, however many were planned.
  const finished = (s: PlanStep) => !!full(s) || (s.kind === 'review' && !due);
  const card = (id: CardId, step?: PlanStep, done = full(step)): HomeCard => ({ id, done, ...(step ? { step } : {}) });
  const review = of('review');
  const game = of('game');
  // Once reviewed, today's game stays as a ticked card, so that the count does not lose it.
  const newest = data.current ? null : newestGame(data.games);
  const last = newest && (!newest.review || dayKey(newest.t) === dayKey(now)) ? newest : null;
  const cards = [
    ...(data.current ? [card('resume')] : []),
    card('lesson', of('unit')),
    card('puzzles', of('puzzles')),
    card('play', game, game ? full(game) : !!p.days[dayKey(now)]?.games),
    ...(last ? [card('last', undefined, !!last.review)] : []),
    review || due ? card('reviews', review, review ? finished(review) : false)
      : card('daily', undefined, p.daily?.date === dayKey(now) && !!p.daily.done),
  ];
  // The count is of the cards on show, so the two always agree. A game to resume is not one of the day's tasks.
  const counted = steps.length ? cards.filter((c) => c.id !== 'resume') : [];
  return { cards, done: counted.filter((c) => c.done).length, total: counted.length };
}

/** The first thing still to do today, or null when the plan is finished. */
export function firstUndone(data: AppData, now = Date.now()): HomeCard | null {
  const { cards, done, total } = homeCards(data, now);
  if (cards[0]!.id === 'resume') return cards[0]!;
  // Before today's plan is made there is still the next lesson.
  if (!total) return cards.find((c) => c.id === 'lesson') ?? null;
  return done >= total ? null : (cards.find((c) => !c.done) ?? null);
}
