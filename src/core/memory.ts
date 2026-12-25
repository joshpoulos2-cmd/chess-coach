import { shuffle } from './vision';

/** Pieces by square, as "wK" or "bP". */
export type Pieces = Record<string, string>;

export function pieceMap(fen: string): Pieces {
  const out: Pieces = {};
  fen.split(' ')[0]!.split('/').forEach((row, i) => {
    let file = 0;
    for (const ch of row) {
      if (/\d/.test(ch)) { file += Number(ch); continue; }
      out[`${'abcdefgh'[file++]}${8 - i}`] = (ch === ch.toUpperCase() ? 'w' : 'b') + ch.toUpperCase();
    }
  });
  return out;
}

export function boardFen(pieces: Pieces): string {
  const rows = [8, 7, 6, 5, 4, 3, 2, 1].map((r) => {
    let row = '', gap = 0;
    for (const f of 'abcdefgh') {
      const p = pieces[f + r];
      if (!p) { gap++; continue; }
      row += (gap || '') + (p[0] === 'w' ? p[1]! : p[1]!.toLowerCase());
      gap = 0;
    }
    return row + (gap || '');
  });
  return `${rows.join('/')} w - - 0 1`;
}

/** Keeps both kings and `n - 2` other pieces. */
export function trimPieces(all: Pieces, n: number, rng: () => number = Math.random): Pieces {
  const kings = Object.entries(all).filter(([, p]) => p[1] === 'K');
  const rest = shuffle(Object.entries(all).filter(([, p]) => p[1] !== 'K'), rng).slice(0, n - kings.length);
  return Object.fromEntries([...kings, ...rest]);
}

/** `extra` counts pieces placed on squares that were empty. */
export const rebuildScore = (real: Pieces, placed: Pieces) => ({
  right: Object.entries(real).filter(([s, p]) => placed[s] === p).length,
  extra: Object.keys(placed).filter((s) => !real[s]).length,
});
