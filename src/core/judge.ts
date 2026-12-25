import { Chess } from 'chess.js';
import { replay, tryMove } from './chess';
import type { Engine } from './engine';
import { whyNot, type Refutation } from './why';

export interface Verdict extends Refutation { /** The move wins too, so it is not a miss. */ also: boolean }

const TIME = 400;
const WINNING = 150;
const HAIR = 50;

/**
 * Looks at a move that is not the puzzle's. `rest` is the right line from `fen`.
 * A move also wins if it mates just as fast, or is winning and within half a pawn of the answer.
 */
export async function judge(
  engine: Pick<Engine, 'analyse'>, fen: string, uci: string, rest: string[], signal?: AbortSignal,
): Promise<Verdict> {
  const after = new Chess(fen);
  const sign = after.turn() === 'w' ? 1 : -1;
  const san = tryMove(after, uci)!.san;
  const found = after.isGameOver()
    ? { cp: 0, mate: null, best: '', lines: [] }
    : await engine.analyse(after.fen(), { movetime: TIME, signal });
  let also = false;
  if (!after.isGameOver()) {
    const line = replay(fen, rest).chess;
    if (line.isCheckmate()) {
      // One of your moves is used up, so the mate left has to be that much shorter.
      also = found.mate !== null && found.mate * sign > 0 && Math.abs(found.mate) <= Math.ceil(rest.length / 2) - 1;
    } else if (found.cp * sign >= WINNING) {
      const right = new Chess(fen);
      tryMove(right, rest[0]!);
      const best = await engine.analyse(right.fen(), { movetime: TIME, signal });
      also = found.cp * sign >= best.cp * sign - HAIR;
    }
  }
  if (also) return { also, text: `${san} also wins, so no miss. The puzzle wants a different move. Try again.` };
  return { also, ...whyNot(fen, uci, rest, found, true) };
}
