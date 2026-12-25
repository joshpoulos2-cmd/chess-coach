import { causeOf, type Cause } from './facts';
import { isMine } from './mistakes';
import { CLASS_NAME, isError, phaseOf, winPercent } from './classify';
import type { Game, GameReview } from './types';

/** The few moments that decided a game, read from the review. */

export interface Moment { /** Moves played when it happened. */ ply: number; label: string; why: string }
export interface Story { moments: Moment[]; turning: number | null; takeaway: string }

const TAKEAWAY: Record<Cause, string> = {
  hung: 'Before you move, check what your opponent could take afterwards.',
  allowedMate: 'Before you move, look at every check your opponent would have.',
  missedMate: 'Look at every check you have before settling on a move.',
  fork: 'Look for moves that attack two things at once.',
  pin: 'Look for pieces that line up with something worth more behind them.',
  skewer: 'Look for two enemy pieces on one line.',
  capture: 'Look at every capture you have before settling on a move.',
  endgame: 'Take longer over moves once few pieces are left.',
  other: 'At each turning point, compare two or three moves before choosing.',
};

export function gameStory(game: Game, review: GameReview, fens: string[]): Story {
  const own = isMine(game); // Otherwise it is two other people's game, told by name.
  const me = game.userColor === 'white' ? 'w' : 'b';
  const sideOf = (i: number) => fens[i]!.split(' ')[1]!;
  const win = review.evals.map((e) => winPercent(e.cp)); // White's side
  const swing = (i: number) => Math.abs(win[i + 1]! - win[i]!);

  // The turning point: the last mistake by the loser after which the winner stayed clearly on top.
  const winner = game.result === '1-0' ? 'w' : game.result === '0-1' ? 'b' : null;
  const onTop = (w: number) => (winner === 'w' ? w >= 65 : w <= 35);
  let turning: number | null = null;
  if (winner) {
    for (let i = review.moves.length - 1; i >= 0; i--) {
      if (sideOf(i) !== winner && isError(review.moves[i]!.cls) && !onTop(win[i]!) && win.slice(i + 1).every(onTop)) {
        turning = i;
        break;
      }
    }
  }

  const found = review.moves.flatMap((m, i) => {
    const mine = sideOf(i) === me;
    const weight = isError(m.cls) ? m.drop + (mine ? 10 : 0) : m.cls === 'brilliant' || m.cls === 'great' ? (mine ? 25 : 12) : 0;
    return weight ? [{ i, weight: i === turning ? 1000 : weight }] : [];
  }).sort((a, b) => b.weight - a.weight);
  // A quiet game still has its biggest swings.
  for (const i of review.moves.map((_, i) => i).sort((a, b) => swing(b) - swing(a))) {
    if (found.length >= 3 || swing(i) < 5) break;
    if (!found.some((f) => f.i === i)) found.push({ i, weight: 0 });
  }

  const moments = found.slice(0, 5).sort((a, b) => a.i - b.i).map(({ i }): Moment => {
    const m = review.moves[i]!;
    const mine = sideOf(i) === me;
    const number = `${Number(fens[i]!.split(' ')[5])}${sideOf(i) === 'w' ? '.' : '...'} ${m.san}`;
    const label = `${own ? (mine ? 'You' : 'Opponent') : sideOf(i) === 'w' ? game.white : game.black}: ${number}, ${CLASS_NAME[m.cls].toLowerCase()}`;
    let why = m.note;
    const reply = review.moves[i + 1];
    if (own && !mine && isError(m.cls)) {
      why = !reply ? 'The game ended here.'
        : isError(reply.cls) || reply.cls === 'inaccuracy' ? `You did not make use of it. ${reply.bestSan} was the move.`
          : `You answered well with ${reply.san}.`;
    } else if (!isError(m.cls) && m.cls !== 'brilliant' && m.cls !== 'great') {
      why = `The chances shifted by ${Math.round(swing(i))} points out of 100 here.`;
    }
    return { ply: i + 1, label, why };
  });

  // One takeaway, from whichever of your mistakes cost most in all.
  const cost = new Map<Cause, number>();
  review.moves.forEach((m, i) => {
    if ((own && sideOf(i) !== me) || !isError(m.cls)) return;
    const sign = sideOf(i) === 'w' ? 1 : -1;
    const cause = causeOf(m, () => fens[i]!, { before: (review.evals[i]!.mate ?? 0) * sign, after: (review.evals[i + 1]!.mate ?? 0) * sign }, phaseOf(fens[i]!));
    cost.set(cause, (cost.get(cause) ?? 0) + m.drop);
  });
  const worst = [...cost].sort((a, b) => b[1] - a[1])[0]?.[0];
  const takeaway = worst ? TAKEAWAY[worst] : `The review found no mistakes or blunders${own ? ' in your moves' : ''}.`;

  return { moments, turning: turning === null ? null : turning + 1, takeaway };
}
