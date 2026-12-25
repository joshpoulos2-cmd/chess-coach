import { Chess } from 'chess.js';
import { uciOf } from './chess';

/** Loading, checking and branching positions for the analysis board. */

/** The main line, one side line, and where you are. */
export interface Tree { start: string; main: string[]; side: { at: number; moves: string[] } | null; inSide: boolean; cursor: number }

export const fresh = (start: string, main: string[] = [], cursor = main.length): Tree => ({ start, main, side: null, inSide: false, cursor });
export const lineOf = (t: Tree) => (t.inSide && t.side ? [...t.main.slice(0, t.side.at), ...t.side.moves] : t.main);

/** Plays a move at the cursor. Leaving the line starts the side line; the main line is never lost. */
export function addMove(t: Tree, uci: string): Tree {
  const cursor = t.cursor + 1;
  if (lineOf(t)[t.cursor] === uci) return { ...t, cursor };
  if (t.inSide && t.side && t.cursor >= t.side.at)
    return { ...t, cursor, side: { at: t.side.at, moves: [...t.side.moves.slice(0, t.cursor - t.side.at), uci] } };
  if (!t.inSide && t.cursor === t.main.length) return { ...t, cursor, main: [...t.main, uci] };
  return { ...t, cursor, inSide: true, side: { at: t.cursor, moves: [uci] } };
}

export function checkPosition(fen: string): string | null {
  let c: Chess;
  try { c = new Chess(fen); } catch (e) { return `Not a legal position: ${(e as Error).message.replace('Invalid FEN: ', '')}.`; }
  const mover = c.turn();
  const other = c.board().flat().find((p) => p && p.type === 'k' && p.color !== mover)!;
  return c.attackers(other.square, mover).length ? 'The side not to move is in check.' : null;
}

const UNREADABLE = 'That is not a FEN or PGN I can read.';

/** FEN or PGN text. Throws with something to show the reader. */
export function readPosition(text: string): { start: string; moves: string[] } {
  const t = text.trim();
  if (/^([1-8pnbrqk]+\/){7}[1-8pnbrqk]+( |$)/i.test(t)) {
    const fields = t.split(/\s+/);
    const fen = [...fields, ...['w', '-', '-', '0', '1'].slice(fields.length - 1)].join(' ');
    const problem = checkPosition(fen);
    if (problem) throw new Error(problem);
    return { start: new Chess(fen).fen(), moves: [] };
  }
  const c = new Chess();
  try { c.loadPgn(t); } catch { throw new Error(UNREADABLE); }
  const history = c.history({ verbose: true });
  if (!history.length && !c.getHeaders().FEN) throw new Error(UNREADABLE);
  return { start: history[0]?.before ?? c.fen(), moves: history.map(uciOf) };
}

export function pgnOf(start: string, moves: string[]): string {
  const c = new Chess(start);
  for (const u of moves) c.move({ from: u.slice(0, 2), to: u.slice(2, 4), promotion: u[4] });
  return c.pgn();
}

/** The analysis board on this position, with any moves to step through. */
export const analyseLink = (fen: string, moves: string[] = []) =>
  `/board/fen/${encodeURIComponent(fen)}${moves.length ? `/${moves.join(',')}` : ''}`;
