import { createEmptyCard, fsrs, generatorParameters, Rating, type Card as FCard, type Grade } from 'ts-fsrs';
import type { Card, CardData, FsrsState } from './types';

const scheduler = fsrs(generatorParameters({ request_retention: 0.9 }));
export { Rating };

const pack = (c: FCard): FsrsState => ({
  due: c.due.getTime(), stability: c.stability, difficulty: c.difficulty, elapsed_days: c.elapsed_days,
  scheduled_days: c.scheduled_days, learning_steps: c.learning_steps, reps: c.reps, lapses: c.lapses,
  state: c.state, ...(c.last_review ? { last_review: c.last_review.getTime() } : {}),
});

const unpack = (s: FsrsState): FCard => ({
  ...s, due: new Date(s.due), last_review: s.last_review ? new Date(s.last_review) : undefined,
});

export function newCard(id: string, data: CardData, now = Date.now()): Card {
  return { id, created: now, data, fsrs: pack(createEmptyCard(new Date(now))) };
}

export function review(card: Card, grade: Grade, now = Date.now()): Card {
  return { ...card, fsrs: pack(scheduler.next(unpack(card.fsrs), new Date(now), grade).card) };
}

export interface Attempt { wrong: boolean; hint: boolean; ms: number; moves?: number }

export function autoGrade({ wrong, hint, ms, moves = 1 }: Attempt): Grade {
  if (wrong) return Rating.Again;
  if (hint || ms > 20_000 * moves) return Rating.Hard;
  if (ms < 5_000 * moves) return Rating.Easy;
  return Rating.Good;
}

export function dueCards(cards: Record<string, Card>, now = Date.now()): Card[] {
  return Object.values(cards).filter((c) => c.fsrs.due <= now).sort((a, b) => a.fsrs.due - b.fsrs.due);
}
