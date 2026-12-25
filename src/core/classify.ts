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
    const evasion = new Chess(x.fen).inCheck() && legal <= 3;
    // Rare: every alternative must be at least ten points worse and no better than roughly level.
    if (isBest && winSecond !== null && winBefore - winSecond >= 10 && winSecond <= 70 && winBefore >= 30
      && !chess.isCheckmate() && !recapture && !grab && !evasion)
      return of('great');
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
    case 'best': return `${san} is the best move.`;
    case 'excellent': return `${san} is nearly as good as anything.`;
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

const CURVE: [number, number][] = [[30, 100], [50, 400], [60, 700], [70, 1000], [80, 1400], [85, 1650], [90, 1950], [95, 2350], [100, 2700]];

/** A rough playing strength for a run of moves of this accuracy. An estimate, not a rating. */
export function performance(accuracy: number): number {
  const i = CURVE.findIndex(([a]) => a >= accuracy);
  if (i <= 0) return CURVE[0]![1];
  const [a0, r0] = CURVE[i - 1]!;
  const [a1, r1] = CURVE[i]!;
  return Math.round((r0 + ((accuracy - a0) / (a1 - a0)) * (r1 - r0)) / 50) * 50;
}
