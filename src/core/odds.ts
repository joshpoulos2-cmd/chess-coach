/** Starting positions that are not the usual one. Games from them are never rated. */
import { Chess, type Square } from 'chess.js';
import { START_FEN } from './chess';
import type { Color, CurrentGame } from './types';

export type OddsPiece = 'pawn' | 'knight' | 'bishop' | 'rook' | 'queen';
export const ODDS_PIECES: [OddsPiece, string][] = [['pawn', 'Pawn'], ['knight', 'Knight'], ['bishop', 'Bishop'], ['rook', 'Rook'], ['queen', 'Queen']];
/** The traditional choice of which one goes: the f pawn, and the queenside pieces. */
const HOME: Record<OddsPiece, [Square, Square]> = {
  pawn: ['f2', 'f7'], knight: ['b1', 'b8'], bishop: ['c1', 'c8'], rook: ['a1', 'a8'], queen: ['d1', 'd8'],
};

export const PAWNS_FEN = '4k3/pppppppp/8/8/8/8/PPPPPPPP/4K3 w - - 0 1';

/** The starting position with one of this side's pieces taken off. */
export function oddsFen(piece: OddsPiece, short: Color): string {
  const c = new Chess(START_FEN);
  c.remove(HOME[piece][short === 'white' ? 0 : 1]);
  const [board, turn] = c.fen().split(' ');
  const lost = piece === 'rook' ? (short === 'white' ? 'Q' : 'q') : '';
  return `${board} ${turn} ${'KQkq'.replace(lost, '')} - 0 1`;
}

/** A game that began somewhere unusual, so a rematch must too, and it is never rated. */
export const isSetUp = (g: Pick<CurrentGame, 'startFen' | 'from'>) => g.startFen !== START_FEN || !!g.from;
