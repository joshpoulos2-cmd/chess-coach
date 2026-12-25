/** Making a move without touching the board: the choices, what they are called, typed moves, and a move said aloud. */
import { Chess, type PieceSymbol, type Square } from 'chess.js';
import { NAME } from './chess';

export interface Choice {
  from: string; to: string; piece: PieceSymbol;
  captured?: PieceSymbol; promotion?: PieceSymbol; enPassant?: boolean; castle?: 'short' | 'long';
  /** Standard notation, without check marks. A premove has none that is certain, so it gets the plain form. */
  san: string;
}

const LETTER = (p: PieceSymbol) => (p === 'p' ? '' : p.toUpperCase());
const ORDER: PieceSymbol[] = ['k', 'q', 'r', 'b', 'n', 'p'];
const bare = (s: string) => s.replace(/[+#!?=x]/g, '').replace(/0/g, 'O');

/**
 * The moves `color` can ask for. On its turn these are the legal moves. Off turn they are premoves,
 * to the squares `reach` gives for each of its pieces.
 */
export function choices(fen: string, color: 'w' | 'b', reach?: (from: string) => string[]): Choice[] {
  const chess = new Chess(fen, { skipValidation: true });
  if (chess.turn() === color) {
    return chess.moves({ verbose: true }).map((m) => ({
      from: m.from, to: m.to, piece: m.piece, captured: m.captured, promotion: m.promotion, enPassant: m.flags.includes('e'),
      castle: m.flags.includes('k') ? 'short' : m.flags.includes('q') ? 'long' : undefined,
      san: m.san.replace(/[+#]/g, ''),
    }));
  }
  if (!reach) return [];
  return chess.board().flat().flatMap((p) => (p && p.color === color ? reach(p.square).flatMap((to): Choice[] => {
    const file = to.charCodeAt(0) - p.square.charCodeAt(0);
    // The board also offers the rook's own square for castling; the king's two steps say the same.
    if (p.type === 'k' && chess.get(to as Square)?.color === color) return [];
    const castle = p.type === 'k' && Math.abs(file) === 2 ? (file > 0 ? 'short' as const : 'long' as const) : undefined;
    const san = castle ? (castle === 'short' ? 'O-O' : 'O-O-O')
      : p.type === 'p' && file ? `${p.square[0]}x${to}` : LETTER(p.type) + to;
    return [{ from: p.square, to, piece: p.type, castle, san }];
  }) : []));
}

/** The pieces that can move, with their squares. */
export function movers(all: Choice[]): { from: string; label: string }[] {
  const seen = new Map<string, PieceSymbol>();
  for (const c of all) seen.set(c.from, c.piece);
  return [...seen].sort(([a, p], [b, q]) => ORDER.indexOf(p) - ORDER.indexOf(q) || a.localeCompare(b))
    .map(([from, p]) => ({ from, label: `${NAME[p][0]!.toUpperCase()}${NAME[p].slice(1)} on ${from}` }));
}

/** Where one piece can go. A promotion is listed once; the piece is chosen next. */
export function destinations(all: Choice[], from: string): { to: string; label: string; promotes: boolean }[] {
  const seen = new Map<string, Choice>();
  for (const c of all) if (c.from === from && !seen.has(c.to)) seen.set(c.to, c);
  return [...seen.values()].sort((a, b) => a.to.localeCompare(b.to)).map((c) => ({
    to: c.to, promotes: !!c.promotion,
    label: c.castle ? `castles ${c.castle}, to ${c.to}`
      : c.enPassant ? `takes pawn on ${c.to}, en passant`
        : c.captured ? `takes ${NAME[c.captured]} on ${c.to}` : c.to,
  }));
}

/** A typed move such as "Nf3", "exd5", "O-O", "e8=N" or "e2e4". */
export function typedMove(text: string, all: Choice[]): { move: Choice } | { problem: 'none' | 'which' } {
  const t = bare(text.trim().replace(/\s+/g, ' '));
  const low = t.toLowerCase();
  const castle = /^castles? (short|long|kingside|queenside)$/.exec(low)?.[1];
  const coords = /^([a-h][1-8])[ -]?(?:to )?([a-h][1-8]) ?([qrbn])?$/.exec(low);
  let found: Choice[];
  if (castle) {
    const side = castle === 'short' || castle === 'kingside' ? 'short' : 'long';
    found = all.filter((c) => c.castle === side);
  } else if (coords) {
    const [, from, to, p] = coords;
    found = all.filter((c) => c.from === from && c.to === to && (!c.promotion || c.promotion === (p ?? 'q')));
  } else {
    // Exact letters first: "bc4" is the b pawn and "Bc4" the bishop.
    found = all.filter((c) => bare(c.san) === t);
    if (!found.length) found = all.filter((c) => bare(c.san).toLowerCase() === low);
    // A pawn that promotes without saying what becomes a queen.
    if (!found.length) found = all.filter((c) => c.promotion === 'q' && bare(c.san).slice(0, -1).toLowerCase() === low);
    // "Nf3" when the board writes "Ngf3", or the other way about.
    const m = /^([KQRBNkqrn])([a-h]?[1-8]?)([a-h][1-8])$/.exec(t);
    if (!found.length && m) {
      found = all.filter((c) => c.piece === m[1]!.toLowerCase() && c.to === m[3] && c.from.includes(m[2]!));
    }
  }
  if (!found.length) return { problem: 'none' };
  if (new Set(found.map((c) => c.from + c.to + (c.promotion ?? ''))).size > 1) return { problem: 'which' };
  return { move: found[0]! };
}

/**
 * The move that led to `fen`, in words. `before` is the position it was played from, if known,
 * and is only believed when it fits the move. Empty if the move does not fit `fen`.
 */
export function saidMove(fen: string, [from, to]: readonly [string, string], before?: string): string {
  const at = new Chess(fen, { skipValidation: true });
  const piece = at.get(to as Square);
  if (!piece) return '';
  const side = piece.color === 'w' ? 'White' : 'Black';
  const was = before ? new Chess(before, { skipValidation: true }) : null;
  const mover = was?.get(from as Square);
  const fits = !!mover && mover.color === piece.color && !at.get(from as Square);
  const files = to.charCodeAt(0) - from.charCodeAt(0);
  let text: string;
  if (piece.type === 'k' && Math.abs(files) === 2) text = `${side} castles ${files > 0 ? 'short' : 'long'}.`;
  else if (fits && mover.type === 'p' && piece.type !== 'p') text = `${side} pawn ${from} to ${to}, now a ${NAME[piece.type]}.`;
  else {
    const taken = fits ? was!.get(to as Square)?.type ?? (mover.type === 'p' && files ? 'p' : undefined) : undefined;
    text = `${side} ${NAME[piece.type]} ${from} to ${to}${taken ? `, taking a ${NAME[taken]}` : ''}.`;
  }
  let end = '';
  try {
    end = at.isCheckmate() ? ' Checkmate.' : at.isStalemate() ? ' Stalemate.' : at.inCheck() ? ' Check.' : '';
  } catch { /* A drill position without kings. */ }
  return text + end;
}
