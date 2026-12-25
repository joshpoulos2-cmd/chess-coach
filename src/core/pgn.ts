import { Chess, type Move } from 'chess.js';
import { posKey, START_FEN } from './chess';

export interface Token { san: string; comment: string; /** A question whose answer is this move. */ ask?: string }
export interface LineMove extends Token { uci: string; from: string; to: string; before: string; after: string }

/**
 * Parses "e4 {why} e5 Nf3": a comment explains the move just before it.
 * A comment starting with "?" is instead a question about the next move.
 */
export function parseAnnotated(pgn: string): Token[] {
  const out: Token[] = [];
  let ask: string | undefined;
  for (const [, comment, word] of pgn.matchAll(/\{([^}]*)\}|([^\s{}]+)/g)) {
    if (comment?.trim().startsWith('?')) {
      ask = comment.trim().slice(1).trim();
    } else if (comment !== undefined) {
      const last = out[out.length - 1];
      if (last) last.comment = comment.trim();
    } else if (word && !/^\d+\.+$/.test(word) && !/^(1-0|0-1|1\/2-1\/2|\*)$/.test(word)) {
      out.push({ san: word.replace(/^\d+\.+/, ''), comment: '', ...(ask ? { ask } : {}) });
      ask = undefined;
    }
  }
  return out;
}

export function buildLine(pgn: string, start = START_FEN): LineMove[] {
  const chess = new Chess(start);
  return parseAnnotated(pgn).map(({ san, comment, ask }) => {
    const before = chess.fen();
    const m: Move = chess.move(san);
    return { san: m.san, comment, ...(ask ? { ask } : {}), uci: m.from + m.to + (m.promotion ?? ''), from: m.from, to: m.to, before, after: chess.fen() };
  });
}

/** Position -> every move that some line of the opening plays from it. */
export function buildTree(lines: LineMove[][]): Map<string, LineMove[]> {
  const tree = new Map<string, LineMove[]>();
  for (const line of lines)
    for (const m of line) {
      const key = posKey(m.before);
      const list = tree.get(key) ?? [];
      const same = list.find((x) => x.uci === m.uci);
      if (!same) list.push({ ...m });
      else if (!same.comment) same.comment = m.comment;
      tree.set(key, list);
    }
  return tree;
}
