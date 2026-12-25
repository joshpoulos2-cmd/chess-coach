// A move the lesson does not list: is it as good as the lesson's?
import { Chess } from 'chess.js';
import { tryMove } from './chess';
import type { Engine } from './engine';
import { terminalEval } from './review';

/** How much worse than the lesson's move still counts as good, in centipawns. */
export const GOOD_WITHIN = 40;

export interface Judged {
  /** Checkmate, or within 0.4 of a pawn of the lesson's move. */
  good: boolean;
  mate: boolean;
  /** The engine's answer to the move. */
  reply: string;
}

export async function judgeMove(
  engine: Pick<Engine, 'analyse'>, fen: string, uci: string, main: string, signal?: AbortSignal,
): Promise<Judged> {
  const look = async (move: string) => {
    const after = new Chess(fen);
    if (!tryMove(after, move)) throw new Error(`Illegal move ${move}`);
    const over = terminalEval(after.fen());
    return { after, value: over ?? await engine.analyse(after.fen(), { movetime: 500, signal }) };
  };
  const tried = await look(uci);
  if (tried.after.isCheckmate()) return { good: true, mate: true, reply: '' };
  const lesson = await look(main);
  const sign = fen.split(' ')[1] === 'w' ? 1 : -1;
  const reply = 'best' in tried.value ? String(tried.value.best) : '';
  return { good: (tried.value.cp - lesson.value.cp) * sign >= -GOOD_WITHIN, mate: false, reply };
}
