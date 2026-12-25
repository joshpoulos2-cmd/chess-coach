import { START_FEN } from './chess';

/**
 * Follows a legal game without a rules engine. Insights looks at hundreds of games,
 * and only needs the material on the board and now and then a position.
 */
export function track(fen = START_FEN) {
  const [rows, side, rights, epStart, halfStart, fullStart] = fen.split(' ');
  const board: string[] = rows!.split('/').reverse().flatMap((r) => [...r].flatMap((c) => (c >= '1' && c <= '8' ? Array<string>(Number(c)).fill('') : [c])));
  let turn = side!;
  let castle = rights === '-' ? '' : rights!;
  let ep = epStart!;
  let half = Number(halfStart);
  let full = Number(fullStart);
  const index = (sq: string) => sq.charCodeAt(0) - 97 + (Number(sq[1]) - 1) * 8;
  const name = (i: number) => String.fromCharCode(97 + (i % 8)) + (Math.floor(i / 8) + 1);
  const CORNERS: Record<string, string> = { a1: 'Q', h1: 'K', a8: 'q', h8: 'k' };

  return {
    /** Pawns not counted: knights and bishops 3, rooks 5, queens 9. */
    pieces(): number {
      let n = 0;
      for (const p of board) {
        const t = p.toLowerCase();
        n += t === 'n' || t === 'b' ? 3 : t === 'r' ? 5 : t === 'q' ? 9 : 0;
      }
      return n;
    },
    turn: () => turn as 'w' | 'b',
    full: () => full,
    fen(): string {
      const out = [];
      for (let r = 7; r >= 0; r--) {
        let row = '';
        let gap = 0;
        for (let f = 0; f < 8; f++) {
          const p = board[r * 8 + f]!;
          if (!p) { gap++; continue; }
          row += (gap || '') + p;
          gap = 0;
        }
        out.push(row + (gap || ''));
      }
      return `${out.join('/')} ${turn} ${castle || '-'} ${ep} ${half} ${full}`;
    },
    move(uci: string) {
      const from = index(uci.slice(0, 2));
      const to = index(uci.slice(2, 4));
      const piece = board[from]!;
      const pawn = piece.toLowerCase() === 'p';
      const capture = !!board[to] || (pawn && uci.slice(2, 4) === ep);
      if (pawn && uci.slice(2, 4) === ep && !board[to]) board[to + (turn === 'w' ? -8 : 8)] = '';
      board[to] = uci[4] ? (turn === 'w' ? uci[4].toUpperCase() : uci[4]) : piece;
      board[from] = '';
      if (piece.toLowerCase() === 'k') {
        if (to - from === 2) { board[from + 1] = board[from + 3]!; board[from + 3] = ''; }
        if (from - to === 2) { board[from - 1] = board[from - 4]!; board[from - 4] = ''; }
        castle = castle.replace(turn === 'w' ? /[KQ]/g : /[kq]/g, '');
      }
      for (const sq of [uci.slice(0, 2), uci.slice(2, 4)]) if (CORNERS[sq]) castle = castle.replace(CORNERS[sq], '');
      ep = '-';
      if (pawn && Math.abs(to - from) === 16) {
        // Only when a pawn could really take, as chess.js writes it.
        const enemy = turn === 'w' ? 'p' : 'P';
        if ((to % 8 > 0 && board[to - 1] === enemy) || (to % 8 < 7 && board[to + 1] === enemy)) ep = name((from + to) / 2);
      }
      half = pawn || capture ? 0 : half + 1;
      if (turn === 'b') full++;
      turn = turn === 'w' ? 'b' : 'w';
    },
  };
}
