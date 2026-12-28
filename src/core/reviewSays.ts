// What the review says and where it stops, worked out from the grades.
import { isError } from './classify';
import { isMine } from './mistakes';
import { overallAccuracy } from './review';
import { gameStory, type Story } from './story';
import type { Game, GameReview, MoveClass } from './types';

const TITLE: Record<MoveClass, string> = {
  brilliant: 'is brilliant', great: 'is a great move', best: 'is best', excellent: 'is excellent', good: 'is good', book: 'is a book move',
  inaccuracy: 'is an inaccuracy', mistake: 'is a mistake', miss: 'is a miss', blunder: 'is a blunder',
};
export const moveTitle = (san: string, cls: MoveClass) => `${san} ${TITLE[cls]}`;

/** The moments that decided the game and every mistake of yours, in order: where "Next" goes. */
export function keyPlies(game: Game, review: GameReview, fens: string[]): number[] {
  const me = game.userColor[0];
  const own = isMine(game);
  return [...new Set([
    ...gameStory(game, review, fens).moments.map((m) => m.ply),
    ...review.moves.flatMap((m, i) => (isError(m.cls) && (!own || fens[i]!.split(' ')[1] === me) ? [i + 1] : [])),
  ])].sort((a, b) => a - b);
}

/** One or two sentences for the top of the review: the result, then what mattered most. */
export function reviewLine(game: Game, review: GameReview, fens: string[], story: Story = gameStory(game, review, fens)): string {
  const own = isMine(game);
  const me = game.userColor[0];
  const n = Math.ceil(game.moves.length / 2);
  const moves = `${n} ${n === 1 ? 'move' : 'moves'}`;
  const winner = game.result === '1-0' ? 'white' : game.result === '0-1' ? 'black' : null;
  const iLost = own && !!winner && winner !== game.userColor;
  const result = game.result === '1/2-1/2' ? `A draw after ${moves}.` : !winner ? 'This game has no result.'
    : !own ? `${game[winner]} won in ${moves}.` : iLost ? 'You lost.' : `You won in ${moves}.`;

  const turn = story.turning;
  const at = turn === null ? '' : `move ${Number(fens[turn - 1]!.split(' ')[5])} is where it turned`;
  if (!own) return at ? `${result} M${at.slice(1)}.` : result;
  if (iLost && at && fens[turn! - 1]!.split(' ')[1] === me) return `You lost, and ${at}. ${story.takeaway}`;
  const mine = (cls: MoveClass) => review.moves.find((m, i) => m.cls === cls && fens[i]!.split(' ')[1] === me);
  const fine = mine('brilliant');
  if (fine) return `${result} ${fine.san} was brilliant.`;
  const great = mine('great');
  if (great && !iLost) return `${result} ${great.san} was a great move.`;
  return `${result} ${story.takeaway}`;
}

/** Fewer moves than this say nothing about a part of the game. */
const PHASE_MOVES = 5;
/** One grade for how a side played a part of the game, or null where there is nothing to say. */
export function phaseGrade(accuracies: number[], decided: boolean): MoveClass | null {
  if (decided || accuracies.length < PHASE_MOVES) return null;
  const a = overallAccuracy(accuracies);
  return a >= 90 ? 'best' : a >= 80 ? 'excellent' : a >= 70 ? 'good' : a >= 60 ? 'inaccuracy' : 'mistake';
}
