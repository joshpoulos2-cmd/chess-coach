import { pieceUrl } from './piece';

/** A still diagram, seen from the side to move. */
export function MiniBoard({ fen }: { fen: string }) {
  const [rows, turn] = fen.split(' ') as [string, string];
  const pieces = rows.split('/').flatMap((row, y) => {
    let x = 0;
    return [...row].flatMap((c) => {
      if (c >= '1' && c <= '8') { x += Number(c); return []; }
      return [{ code: (c === c.toUpperCase() ? 'w' : 'b') + c.toUpperCase(), x: x++, y }];
    });
  });
  const at = (n: number) => `${(turn === 'b' ? 7 - n : n) * 12.5}%`;
  return (
    <span class="mini" aria-hidden="true">
      {pieces.map((p) => <img key={`${p.x}${p.y}`} src={pieceUrl(p.code)} alt="" style={{ left: at(p.x), top: at(p.y) }} />)}
    </span>
  );
}
