import { Chess, type Move } from 'chess.js';
import { captureGain, sanOf, tryMove, VALUE } from './chess';
import type { Analysis } from './engine';
import type { Evaluation, MoveClass } from './types';

/** The one place a move gets its grade, used by live feedback and by game review. */

export const winPercent = (cp: number) => 50 + 50 * (2 / (1 + Math.exp(-0.00368208 * cp)) - 1);

/** Win% lost by the side that moved. */
export function winDrop(before: Evaluation, after: Evaluation, mover: 'w' | 'b'): number {
  const sign = mover === 'w' ? 1 : -1;
  return Math.max(0, winPercent(before.cp * sign) - winPercent(after.cp * sign));
}

export const CLASS_NAME: Record<MoveClass, string> = {
  brilliant: 'Brilliant', great: 'Great', best: 'Best', excellent: 'Excellent', good: 'Good', book: 'Book',
  inaccuracy: 'Inaccuracy', mistake: 'Mistake', miss: 'Miss', blunder: 'Blunder',
};
export const CLASS_ORDER = Object.keys(CLASS_NAME) as MoveClass[];
export const isSlip = (c: MoveClass) => c === 'inaccuracy' || c === 'mistake' || c === 'miss' || c === 'blunder';
export const isError = (c: MoveClass) => c === 'mistake' || c === 'miss' || c === 'blunder';

export interface Judged {
  fen: string;
  uci: string;
  /** Position before the move, ideally with two or more lines. */
  before: Analysis;
  after: Evaluation;
  book?: boolean;
  /** The opponent's move that led here. */
  prev?: { uci: string; captured: boolean; drop: number };
}

/** Material a piece move puts up for grabs: what the opponent can win, less what the move itself took. */
function offered(fen: string, m: Move): number {
  const after = new Chess(m.after);
  const already = new Map<string, number>();
  // What was hanging before the move is not a new offer. (In check the question has no meaning.)
  if (!new Chess(fen).inCheck()) {
    const flipped = fen.split(' ');
    flipped[1] = flipped[1] === 'w' ? 'b' : 'w';
    flipped[3] = '-';
    const then = new Chess(flipped.join(' '), { skipValidation: true });
    for (const c of then.moves({ verbose: true })) {
      if (c.captured) already.set(c.to, Math.max(already.get(c.to) ?? 0, captureGain(then, c)));
    }
  }
  const taken = m.captured ? VALUE[m.captured] : 0;
  let best = 0;
  for (const c of after.moves({ verbose: true })) {
    if (!c.captured || c.captured === 'p') continue;
    if (c.to !== m.to && (already.get(c.to) ?? 0) >= 2) continue;
    const net = captureGain(after, c) - taken;
    if (net < 2 || net <= best) continue;
    // Not a sacrifice if something of the same size can be taken straight back elsewhere.
    const next = new Chess(c.after);
    const back = Math.max(0, ...next.moves({ verbose: true }).filter((r) => r.captured && r.to !== c.to).map((r) => captureGain(next, r)));
    if (back < net) best = net;
  }
  return best;
}

/** The piece on a square could be won there and then, had the other side the move. */
function enPrise(fen: string, square: string): boolean {
  const flipped = fen.split(' ');
  flipped[1] = flipped[1] === 'w' ? 'b' : 'w';
  flipped[3] = '-';
  const other = new Chess(flipped.join(' '), { skipValidation: true });
  return other.moves({ verbose: true }).some((c) => c.to === square && !!c.captured && captureGain(other, c) >= 2);
}

export function judge(x: Judged): { cls: MoveClass; drop: number } {
  const chess = new Chess(x.fen);
  const me = chess.turn();
  const sign = me === 'w' ? 1 : -1;
  const legal = chess.moves().length;
  const m = tryMove(chess, x.uci);
  const isBest = x.uci === x.before.best;
  const drop = isBest || chess.isCheckmate() ? 0 : winDrop(x.before, x.after, me);
  const of = (cls: MoveClass) => ({ cls, drop });
  if (!m) return of('good');
  if (x.book && drop <= 10) return of('book');

  const winBefore = winPercent(x.before.cp * sign);
  const winAfter = winPercent(x.after.cp * sign);
  const second = x.before.lines.find((l) => l.pv[0] !== x.before.best);
  const winSecond = second ? winPercent(second.cp * sign) : null;

  if (drop <= 2 && legal > 1) {
    const easy = (winSecond ?? winBefore) >= 90;
    if (!easy && winAfter >= 45 && offered(x.fen, m) >= 2) return of('brilliant');
    // Only one move holds: not counting the obvious ones.
    const recapture = !!x.prev?.captured && x.prev.uci.slice(2, 4) === m.to;
    const grab = !!m.captured && captureGain(new Chess(x.fen), m) >= 1;
    // Getting out of check, or moving a piece that was about to be lost, is what anyone would do.
    const evasion = new Chess(x.fen).inCheck();
    const rescue = !evasion && enPrise(x.fen, m.from);
    // Rare: every alternative must be at least ten points worse and no better than roughly level.
    if (isBest && winSecond !== null && winBefore - winSecond >= 10 && winSecond <= 70 && winBefore >= 30
      && !chess.isCheckmate() && !recapture && !grab && !evasion && !rescue)
      return of('great');
  }
  // Allowing a forced mate that was not there before, however bad things were already.
  if (!isBest && x.before.mate === null && x.after.mate !== null && x.after.mate * sign < 0) {
    const cp = x.before.cp * sign;
    if (cp >= -700) return of('blunder');
    if (cp >= -1000) return of(drop > 20 ? 'blunder' : 'mistake');
    return of(drop > 10 ? 'mistake' : 'inaccuracy');
  }

  if (isBest || drop <= 0.5) return of('best');

  // Let an opponent's error go without ending up worse.
  const missedMate = x.before.mate !== null && x.before.mate * sign > 0 && !(x.after.mate !== null && x.after.mate * sign > 0);
  if (drop >= 10 && winAfter >= 45 && ((x.prev?.drop ?? 0) >= 10 || missedMate)) return of('miss');

  if (drop <= 2) return of('excellent');
  if (drop <= 5) return of('good');
  if (drop <= 10) return of('inaccuracy');
  return of(drop <= 20 ? 'mistake' : 'blunder');
}

/** A short line for a graded move. Slips get a fuller explanation elsewhere. */
export function praise(cls: MoveClass, san: string, fen: string, best: string): string {
  switch (cls) {
    case 'brilliant': return `${san} gives up material on purpose, and it holds up.`;
    case 'great': return `${san} was the only move that kept things this good.`;
    // These say nothing by themselves: the caller says what the move does, or shows the badge alone.
    case 'best': case 'excellent': return '';
    case 'book': return `${san} is a known opening move.`;
    case 'miss': return `${san} lets the chance go. ${sanOf(fen, best)} would have made use of it.`;
    default: return best ? `${sanOf(fen, best)} was better.` : '';
  }
}

export type Phase = 'opening' | 'middlegame' | 'endgame';
export const PHASES: Phase[] = ['opening', 'middlegame', 'endgame'];

/** Opening: the first ten moves each. Endgame: little more than a rook and a minor piece each. */
export function phaseOf(fen: string): Phase {
  const [board, , , , , full] = fen.split(' ');
  let pieces = 0;
  for (const c of board!.toLowerCase()) if ('nbrq'.includes(c)) pieces += VALUE[c as 'n'];
  if (pieces <= 16) return 'endgame';
  return Number(full) <= 10 ? 'opening' : 'middlegame';
}
