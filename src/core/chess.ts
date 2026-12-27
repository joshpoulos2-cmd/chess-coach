import { Chess, type Move, type PieceSymbol, type Square } from 'chess.js';

export const START_FEN = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1';
export const VALUE: Record<PieceSymbol, number> = { p: 1, n: 3, b: 3, r: 5, q: 9, k: 100 };
export const NAME: Record<PieceSymbol, string> = { p: 'pawn', n: 'knight', b: 'bishop', r: 'rook', q: 'queen', k: 'king' };

export const posKey = (fen: string) => fen.split(' ').slice(0, 4).join(' ');
export const uciOf = (m: { from: string; to: string; promotion?: string }) => m.from + m.to + (m.promotion ?? '');
export const parseUci = (u: string) => ({ from: u.slice(0, 2) as Square, to: u.slice(2, 4) as Square, promotion: u[4] });

/**
 * Castling may be made by putting the king on its rook. Where `from` to `to` is that, and castling that way is
 * legal, this is the square the king goes to.
 */
export function castleTarget(fen: string, from: string, to: string): string | null {
  if (from[1] !== to[1] || (to[0] !== 'a' && to[0] !== 'h')) return null;
  const chess = new Chess(fen, { skipValidation: true });
  const king = chess.get(from as Square), rook = chess.get(to as Square);
  if (king?.type !== 'k' || rook?.type !== 'r' || rook.color !== king.color || chess.turn() !== king.color) return null;
  const target = `${to[0] === 'h' ? 'g' : 'c'}${from[1]}`;
  const flag = to[0] === 'h' ? 'k' : 'q';
  return chess.moves({ square: from as Square, verbose: true }).some((m) => m.to === target && m.flags.includes(flag)) ? target : null;
}

export function tryMove(chess: Chess, uci: string): Move | null {
  try { return chess.move(parseUci(uci)); } catch { return null; }
}

export function sanOf(fen: string, uci: string): string {
  return tryMove(new Chess(fen), uci)?.san ?? uci;
}

export function lineSan(fen: string, pv: string[], max = 4): string {
  const c = new Chess(fen);
  const out: string[] = [];
  for (const u of pv.slice(0, max)) {
    const m = tryMove(c, u);
    if (!m) break;
    out.push(m.san);
  }
  return out.join(' ');
}

export function replay(startFen: string, moves: string[]): { chess: Chess; fens: string[]; sans: string[] } {
  const chess = new Chess(startFen);
  const fens = [chess.fen()];
  const sans: string[] = [];
  for (const u of moves) {
    const m = tryMove(chess, u);
    if (!m) break;
    sans.push(m.san);
    fens.push(chess.fen());
  }
  return { chess, fens, sans };
}

export function dests(chess: Chess): Map<Square, Square[]> {
  const map = new Map<Square, Square[]>();
  for (const m of chess.moves({ verbose: true })) {
    const list = map.get(m.from) ?? [];
    if (!list.includes(m.to)) list.push(m.to);
    map.set(m.from, list);
  }
  return map;
}

/** Best material the side to move wins by capturing on a square (static exchange, legal moves only). */
export function exchange(chess: Chess, square: Square): number {
  const captures = chess.moves({ verbose: true }).filter((m) => m.to === square && m.captured);
  if (!captures.length) return 0;
  captures.sort((a, b) => VALUE[a.piece] - VALUE[b.piece]);
  return Math.max(0, captureGain(chess, captures[0]!));
}

export function captureGain(chess: Chess, m: Move): number {
  const next = new Chess(m.after);
  const promo = m.promotion ? VALUE[m.promotion] - 1 : 0;
  return (m.captured ? VALUE[m.captured] : 0) + promo - exchange(next, m.to);
}

/** Material balance from the point of view of `color`. */
export function material(chess: Chess, color: 'w' | 'b'): number {
  let sum = 0;
  for (const row of chess.board())
    for (const p of row) if (p && p.type !== 'k') sum += p.color === color ? VALUE[p.type] : -VALUE[p.type];
  return sum;
}

/** Material gained by the first mover after playing a line, cut off at a quiet point. */
export function pvGain(fen: string, pv: string[], max = 6): number {
  const c = new Chess(fen);
  const me = c.turn();
  const start = material(c, me);
  let gain = 0;
  let open: Move | null = null; // a capture of ours still waiting for a reply
  for (let i = 0; i < pv.length && i < max + 2; i++) {
    const m = tryMove(c, pv[i]!);
    if (!m) break;
    const quiet = !m.captured && !m.promotion && !c.inCheck();
    // Judge the balance only after the opponent has had a chance to recapture.
    if (i % 2 === 1 || c.isCheckmate()) gain = material(c, me) - start;
    open = i % 2 === 0 && m.captured ? m : null;
    if (i >= max && quiet) break;
  }
  if (open) gain = material(c, me) - start - exchange(c, open.to);
  return gain;
}

/** The square n steps from sq in a direction, or null off the board. */
export const offset = (dir: number[], sq: Square, n: number): Square | null => {
  const f = sq.charCodeAt(0) - 97 + dir[0]! * n;
  const r = Number(sq[1]) - 1 + dir[1]! * n;
  return f >= 0 && f < 8 && r >= 0 && r < 8 ? ((String.fromCharCode(97 + f) + (r + 1)) as Square) : null;
};
