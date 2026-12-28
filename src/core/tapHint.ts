// What to say after a wrong answer, or for the Hint button, without giving the answer.
import { Chess, type Square } from 'chess.js';
import { defaultWhy } from './bites';

const COLOUR = { w: 'white', b: 'black' } as const;

/**
 * Level 1 says what kind of square to look for, level 2 the file. `tapped` is empty when Hint was pressed
 * before any tap; `found` are the right squares already tapped, where a question wants several.
 */
export function tapHint(bite: { fen: string; squares: string[]; sides?: boolean }, tapped: string, level: 1 | 2, found: string[] = []): string {
  const left = bite.squares.filter((s) => !found.includes(s));
  if (level === 2) return `${left.length > 1 ? 'One of them' : 'It'} is on the ${left[0]![0]}-file.`;
  const chess = new Chess(bite.fen, { skipValidation: true });
  const at = (sq: string) => chess.get(sq as Square);
  const right = left.map(at);
  const pieces = right.every((p) => !!p);
  const empty = right.every((p) => !p);
  // Where choosing the side is the question, its colour is the answer.
  const colour = pieces && !bite.sides && right.every((p) => p!.color === right[0]!.color) ? right[0]!.color : null;
  if (!tapped) {
    if (empty) return 'Look for an empty square.';
    if (colour) return `Look for a ${COLOUR[colour]} piece.`;
    return pieces ? 'Look for a piece.' : 'Read the question again and check each one in turn.';
  }
  const hit = at(tapped);
  if (pieces && !hit) return `${tapped} is empty. Look for a piece.`;
  if (empty && hit) return `There is a piece on ${tapped}. Look for an empty square.`;
  if (colour && hit && hit.color !== colour) return `That is a ${COLOUR[hit.color]} piece. Look for a ${COLOUR[colour]} one.`;
  return `Not ${tapped}. Read the question again and check each one in turn.`;
}

/** What the right move does, as a clue. Empty where the words would give the move away, or say nothing. */
export function moveClue(m: { uci: string; san: string; why: string }): string {
  const { uci, san, why } = m;
  if (!why || why === defaultWhy({ san })) return '';
  if (why.includes(uci.slice(2, 4)) || why.includes(san.replace(/[+#]/g, '')) || (san.startsWith('O-O') && /castl/i.test(why))) return '';
  return `Find the move that does this: ${why}`;
}
