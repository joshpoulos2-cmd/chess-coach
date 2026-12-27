// Why a move in a lesson was wrong, in plain words, only where the board itself shows it.
import { Chess } from 'chess.js';
import { exchange, NAME, sanOf, tryMove, VALUE } from './chess';
import { facts, type FactKind } from './why';

/** What an answer can do that is worth saying, worst first. */
const HURTS: FactKind[] = ['fork', 'through', 'pin', 'skewer', 'promotes', 'threat'];
/** Said to the owner of the pieces named. */
const yours = (text: string) => text.replace(/\bthe (?=(?:undefended )?(?:pawn|knight|bishop|rook|queen|king)\b)/g, 'your ');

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
  // A fork or a pin says nothing if the piece that makes it can simply be taken.
  if (exchange(probe, r.to) > 0) return '';
  // Nor does a pinned pawn: it is seldom what is wrong with the move.
  const found = facts(chess, r).filter((f) => !f.text.startsWith('pins the pawn'));
  const hurt = HURTS.map((k) => found.find((f) => f.kind === k)).find(Boolean);
  if (hurt) return `It allows ${sanOf(chess.fen(), reply)}, which ${yours(hurt.text)}.`;
  return '';
}
