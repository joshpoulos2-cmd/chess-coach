import { Chess } from 'chess.js';
import { tryMove } from './chess';
import type { Engine } from './engine';
import type { Evaluation } from './types';

/** A position's value to the player who just moved (or is about to). */
export interface Score { cp: number; mates: boolean }

export const fromEval = (e: Evaluation, mover: 'w' | 'b'): Score => {
  const sign = mover === 'w' ? 1 : -1;
  return { cp: e.cp * sign, mates: e.mate !== null && e.mate * sign > 0 };
};

export const MARGIN_CP = 50;
/** Any mate matches a game move that mates; otherwise within half a pawn is as good. */
export const equallyGood = (tried: Score, game: Score) =>
  game.mates ? tried.mates : tried.mates || tried.cp >= game.cp - MARGIN_CP;

const DEPTH = 14;

export async function scoreMove(engine: Engine, fen: string, uci: string, signal?: AbortSignal): Promise<Score> {
  const chess = new Chess(fen);
  const mover = chess.turn();
  tryMove(chess, uci);
  if (chess.isCheckmate()) return { cp: 10_000, mates: true };
  if (chess.isDraw()) return { cp: 0, mates: false };
  return fromEval(await engine.analyse(chess.fen(), { depth: DEPTH, signal }), mover);
}

/** The game move plus every other top engine choice that is as good. */
export async function acceptedMoves(engine: Engine, fen: string, game: string): Promise<string[]> {
  const target = await scoreMove(engine, fen, game);
  const mover = new Chess(fen).turn();
  const { lines } = await engine.analyse(fen, { depth: DEPTH, multipv: 5 });
  return [...new Set([game, ...lines.filter((l) => equallyGood(fromEval(l, mover), target)).map((l) => l.pv[0]!)])];
}
