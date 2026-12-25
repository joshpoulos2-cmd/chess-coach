// Why a move in a lesson was wrong, in plain words, only where the board itself shows it.
import { Chess } from 'chess.js';
import { exchange, NAME, sanOf, tryMove, VALUE } from './chess';

/** `reply` is the answer to `uci`, when one is known. Empty when nothing certain can be said. */
export function missWhy(fen: string, uci: string, reply = ''): string {
  const chess = new Chess(fen);
  const m = tryMove(chess, uci);
  if (!m) return '';
  if (chess.isStalemate()) return 'That is stalemate: no legal move and no check, so the game would be drawn.';
  const taken = m.captured ? VALUE[m.captured] : 0;
  if (exchange(chess, m.to) > taken) return `Your ${NAME[m.promotion ?? m.piece]} on ${m.to} can be taken and you lose material.`;
  if (!reply) return '';
  const probe = new Chess(chess.fen());
  const r = tryMove(probe, reply);
  if (!r) return '';
  if (probe.isCheckmate()) return `It allows ${sanOf(chess.fen(), reply)}, which is checkmate.`;
  if (r.captured && exchange(chess, r.to) > taken) return `It leaves your ${NAME[r.captured]} on ${r.to} to be taken.`;
  return '';
}
