import { Chess } from 'chess.js';
import { sanOf, tryMove } from './chess';
import type { Evaluation } from './types';
import { inTablebase, type Tablebase } from './tablebase';
import type { Lookup } from './lichess';

/** Finds the move in a failed endgame attempt that let the result go. */

export interface Slip {
  /** The position you moved from. */
  fen: string;
  /** Your move number in this attempt, from 1. */
  n: number;
  uci: string; san: string;
  /** A move that kept the result, if known. */
  better: { uci: string; san: string } | null;
  /** True when the engine judged any of it, so it is not certain. */
  estimate: boolean;
}
export type Finding =
  | { kind: 'slip'; slip: Slip }
  /** The result was still there at the end: you ran out of moves, or repeated. */
  | { kind: 'kept'; estimate: boolean }
  | { kind: 'unknown' };

interface Deps {
  tablebase: (fen: string) => Promise<Lookup<Tablebase>>;
  /** White-relative engine evaluation and best move. */
  engine: (fen: string) => Promise<Evaluation & { best: string }>;
}

export async function findSlip(start: string, moves: string[], goal: 'win' | 'draw', deps: Deps): Promise<Finding> {
  const chess = new Chess(start);
  const me = chess.turn();
  /** Positions where you were to move, and the move you chose. */
  const mine: { fen: string; uci: string }[] = [];
  for (const uci of moves) {
    const fen = chess.fen();
    const turn = chess.turn();
    if (!tryMove(chess, uci)) break;
    if (turn === me) mine.push({ fen, uci });
  }
  if (!mine.length) return { kind: 'unknown' };

  let estimate = false;
  let network = true;
  const seen = new Map<string, { holds: boolean; better: string | null }>();

  /** Is the goal still there for you in this position? */
  const judge = async (fen: string) => {
    const known = seen.get(fen);
    if (known) return known;
    const c = new Chess(fen);
    const myTurn = c.turn() === me;
    let out: { holds: boolean; better: string | null } | null = null;
    if (c.isGameOver()) out = { holds: c.isCheckmate() ? !myTurn : goal === 'draw', better: null };
    else if (network && inTablebase(fen)) {
      const res = await deps.tablebase(fen);
      if (!res.ok) network = false;
      else if (res.data.outcome !== 'unknown') {
        const o = res.data.outcome;
        // For the other side to move, their loss is your win.
        const holds = goal === 'win' ? o === (myTurn ? 'win' : 'loss') : myTurn ? o !== 'loss' : o !== 'win';
        const keep = res.data.moves.find((m) => (goal === 'win' ? m.outcome === 'win' : m.outcome !== 'loss'));
        out = { holds, better: myTurn && holds ? keep?.uci ?? null : null };
      }
    }
    if (!out) {
      estimate = true;
      const e = await deps.engine(fen);
      const cp = me === 'w' ? e.cp : -e.cp;
      const holds = cp >= (goal === 'win' ? 200 : -200);
      out = { holds, better: myTurn && holds ? e.best : null };
    }
    seen.set(fen, out);
    return out;
  };

  // Holds before your move lo, not before hi (or at the very end). Halving keeps the lookups few.
  if (!(await judge(mine[0]!.fen)).holds) return { kind: 'unknown' };
  const end = chess.fen();
  // A repeated position or the fifty move rule ends the game without the position itself being lost.
  const ranOut = chess.isDraw() && !chess.isStalemate() && !chess.isInsufficientMaterial();
  if (!ranOut && (await judge(end)).holds) return { kind: 'kept', estimate };
  if (ranOut && goal === 'win') {
    const last = new Chess(end, { skipValidation: true });
    const fen = last.fen().replace(/ \d+ (\d+)$/, ' 0 $1');
    if ((await judge(fen)).holds) return { kind: 'kept', estimate };
  }
  let lo = 0;
  let hi = mine.length;
  while (hi - lo > 1) {
    const mid = (lo + hi) >> 1;
    if ((await judge(mine[mid]!.fen)).holds) lo = mid;
    else hi = mid;
  }
  const { fen, uci } = mine[lo]!;
  const { better } = await judge(fen);
  // An engine that would have played the same move cannot say it was the mistake.
  if (better === uci) return { kind: 'unknown' };
  return {
    kind: 'slip',
    slip: { fen, n: lo + 1, uci, san: sanOf(fen, uci), better: better ? { uci: better, san: sanOf(fen, better) } : null, estimate },
  };
}
