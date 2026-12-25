import { Chess } from 'chess.js';
import { captureGain, START_FEN, tryMove, VALUE } from './chess';
import { isError, winPercent, type Phase } from './classify';
import { parseControl, category, type Category } from './clock';
import { track } from './track';
import { yours } from './yours';
import type { Color, Game, ReviewedMove } from './types';

/** What one reviewed game says about the user. Worked out once per game and kept. */

export type Cause = 'hung' | 'allowedMate' | 'missedMate' | 'fork' | 'pin' | 'skewer' | 'capture' | 'endgame' | 'other';

export interface Facts {
  id: string;
  t: number;
  color: Color;
  /** 1 won, 0.5 drawn, 0 lost, null unfinished. */
  score: number | null;
  speed: Category;
  opponent: 'stronger' | 'level' | 'weaker' | null;
  /** Full moves in the game. */
  length: number;
  opening: string | null;
  /** Average accuracy of your moves outside the book, 0 to 100. */
  accuracy: number;
  phase: Record<Phase, { sum: number; n: number }>;
  causes: Cause[];
  /** Mistakes made in the endgame, whatever the cause. */
  endgameErrors: number;
  /** Moves and mistakes with under a fifth of the clock left, and with more. */
  trouble: { low: number; lowErrors: number; rest: number; restErrors: number } | null;
  hadWin: boolean;
  hadLoss: boolean;
}

/** Fewer of your moves than this and the game says little. */
export const MIN_MOVES = 10;

/** Your own games from the normal start. Pasted games may be anyone's. */
export const counts = (g: Game) => !!g.review && g.source !== 'pgn' && yours(g) && g.startFen === START_FEN;

/** "B20 Sicilian Defense: Smith-Morra Gambit" is "Sicilian Defense". */
export const openingFamily = (name: string) => name.replace(/^[A-E]\d\d\s+/, '').split(/[:,]/)[0]!.trim();

/** The cause of one mistake, from what review stored or, failing that, from the board. */
export function causeOf(move: ReviewedMove, fen: () => string, mate: { before: number; after: number }, phase: Phase): Cause {
  const n = move.note;
  const kind = move.kind
    ?? (/allows mate in/.test(n) ? 'allowedMate' : /You had mate in/.test(n) ? 'missedMate' : /loses material/.test(n) ? 'hanging'
      : /wins material by taking/.test(n) ? 'missedCapture' : /, a fork /.test(n) ? 'fork' : /, a pin /.test(n) ? 'pin'
        : /, a skewer /.test(n) ? 'skewer' : null);
  if (kind === 'hanging') return 'hung';
  if (kind === 'missedCapture') return 'capture';
  if (kind && kind !== 'other') return kind;
  if (!kind) {
    // A missed chance has no explanation stored.
    if (mate.before > 0 && !(mate.after > 0)) return 'missedMate';
    const c = new Chess(fen());
    const best = move.best && move.best !== move.uci ? tryMove(new Chess(c.fen()), move.best) : null;
    if (best?.captured) {
      const taken = c.get(move.uci.slice(2, 4) as 'a1');
      if (captureGain(c, best) >= 1 && captureGain(c, best) > (taken ? VALUE[taken.type] : 0)) return 'capture';
    }
  }
  return phase === 'endgame' ? 'endgame' : 'other';
}

function speedOf(g: Game): Category {
  return g.category ?? category(g.control ? parseControl(g.control) : null);
}

function compute(g: Game): Facts | null {
  const review = g.review!;
  const me = g.userColor === 'white' ? 'w' : 'b';
  const sign = me === 'w' ? 1 : -1;
  const board = track();
  const phase: Facts['phase'] = { opening: { sum: 0, n: 0 }, middlegame: { sum: 0, n: 0 }, endgame: { sum: 0, n: 0 } };
  const causes: Cause[] = [];
  let mine = 0;
  let endgameErrors = 0;

  const control = g.control ? parseControl(g.control) : null;
  const clocks = control && g.clocks?.length === g.moves.length ? g.clocks : null;
  const trouble = clocks ? { low: 0, lowErrors: 0, rest: 0, restErrors: 0 } : null;

  for (const [i, move] of review.moves.entries()) {
    if (board.turn() === me) {
      mine++;
      const ph: Phase = board.pieces() <= 16 ? 'endgame' : board.full() <= 10 ? 'opening' : 'middlegame';
      const error = isError(move.cls);
      if (move.cls !== 'book') {
        phase[ph].sum += move.accuracy;
        phase[ph].n++;
      }
      if (error) {
        if (ph === 'endgame') endgameErrors++;
        const before = review.evals[i]?.mate ?? 0;
        const after = review.evals[i + 1]?.mate ?? 0;
        causes.push(causeOf(move, () => board.fen(), { before: before * sign, after: after * sign }, ph));
      }
      if (trouble) {
        // The clock as your turn began.
        const left = i >= 2 ? clocks![i - 2]! : control!.base;
        if (left < control!.base * 0.2) { trouble.low++; if (error) trouble.lowErrors++; }
        else { trouble.rest++; if (error) trouble.restErrors++; }
      }
    }
    board.move(g.moves[i]!);
  }
  if (mine < MIN_MOVES) return null;

  // "Clearly" means two positions running, so one stray number does not count.
  const win = review.evals.map((e) => winPercent(e.cp * sign));
  const held = (test: (w: number) => boolean) => win.some((w, i) => i > 0 && test(w) && test(win[i - 1]!));
  const sum = phase.opening.sum + phase.middlegame.sum + phase.endgame.sum;
  const n = phase.opening.n + phase.middlegame.n + phase.endgame.n;
  const theirs = g.botElo ?? g.oppElo;
  const yours = g.source === 'bot' ? undefined : g.userElo;
  return {
    id: g.id, t: g.t, color: g.userColor,
    score: g.result === '*' ? null : g.result === '1/2-1/2' ? 0.5 : (g.result === '1-0') === (me === 'w') ? 1 : 0,
    speed: speedOf(g),
    // Imported games only: a bot's number and your in-app rating are not the same scale.
    opponent: theirs && yours ? (theirs - yours > 75 ? 'stronger' : yours - theirs > 75 ? 'weaker' : 'level') : null,
    length: Math.ceil(review.moves.length / 2),
    opening: g.opening ? openingFamily(g.opening) : null,
    accuracy: n ? sum / n : 100,
    phase, causes, endgameErrors, trouble,
    hadWin: held((w) => w >= 80),
    hadLoss: held((w) => w <= 20),
  };
}

// A saved game is a new object whenever it changes, so the object is the key.
const cache = new WeakMap<Game, Facts | null>();
export function factsOf(g: Game): Facts | null {
  let f = cache.get(g);
  if (f === undefined) cache.set(g, (f = compute(g)));
  return f;
}
