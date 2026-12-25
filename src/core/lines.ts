import { Chess } from 'chess.js';
import { replay, VALUE } from './chess';
import type { Evaluation } from './types';

/** An engine line made playable: fens[i] is the position after i moves. */
export interface Line { sans: string[]; ucis: string[]; fens: string[] }

export function lineFrom(fen: string, pv: string[], max = 12): Line {
  const { sans, fens } = replay(fen, pv.slice(0, max));
  return { sans, fens, ucis: pv.slice(0, sans.length) };
}

/** "12." or "12..." before move i of a line starting at `fen`, or '' where none is needed. */
export function moveNumber(fen: string, i: number): string {
  const f = fen.split(' ');
  const half = (Number(f[5] ?? 1) - 1) * 2 + (f[1] === 'b' ? 1 : 0) + i;
  const white = half % 2 === 0;
  return white || i === 0 ? `${Math.floor(half / 2) + 1}${white ? '.' : '...'}` : '';
}

/**
 * How much of a line to play so that it stops on a quiet position: at least to the last capture,
 * check or promotion near the start, and never in the middle of an exchange.
 */
export function quietLength(fen: string, pv: string[], min = 4, look = 9): number {
  const c = new Chess(fen);
  const moves = replay(fen, pv).sans.map((_, i) => {
    const u = pv[i]!;
    return c.move({ from: u.slice(0, 2), to: u.slice(2, 4), ...(u[4] ? { promotion: u[4] } : {}) });
  });
  const loud = (i: number) => !!moves[i] && (!!moves[i]!.captured || !!moves[i]!.promotion || /[+#]/.test(moves[i]!.san));
  let end = Math.min(min, moves.length);
  for (let i = 0; i < Math.min(look, moves.length); i++) if (loud(i)) end = Math.max(end, i + 1);
  while (end < moves.length && (moves[end]!.captured || moves[end - 1]!.san.includes('+'))) end++;
  return end;
}

const NAMES = { p: 'pawn', n: 'knight', b: 'bishop', r: 'rook', q: 'queen' } as const;
type Kind = keyof typeof NAMES;
const KINDS = ['q', 'r', 'b', 'n', 'p'] as Kind[];

const count = (fen: string) => {
  const out: Record<string, number> = {};
  for (const ch of fen.split(' ')[0]!) if (/[a-z]/i.test(ch)) out[ch] = (out[ch] ?? 0) + 1;
  return out;
};

const phrase = (list: Kind[]) => {
  const parts = KINDS.flatMap((k) => {
    const n = list.filter((x) => x === k).length;
    return n === 0 ? [] : n === 1 ? [`a ${NAMES[k]}`] : [`${['two', 'three', 'four', 'five', 'six', 'seven', 'eight'][n - 2]} ${NAMES[k]}s`];
  });
  return parts.length > 1 ? `${parts.slice(0, -1).join(', ')} and ${parts.at(-1)}` : parts[0] ?? '';
};

/**
 * What the line shows, counted on the board. `line` starts before the move being asked about and
 * `you` says whether its first move was the reader's. `e` is the engine's score, white relative.
 */
export function outcome(line: Line, e: Evaluation, you: boolean): string {
  const start = line.fens[0]!;
  const end = line.fens.at(-1)!;
  const me = start.split(' ')[1] as 'w' | 'b';
  const side = me === 'w' ? 'White' : 'Black';
  const other = me === 'w' ? 'Black' : 'White';
  const who = you ? 'you' : side;
  const last = new Chess(end);
  if (last.isCheckmate())
    return last.turn() === me ? `The line ends with ${who} checkmated.` : `The line ends in checkmate by ${who}.`;
  if (e.mate !== null && e.mate !== 0) {
    const mine = e.mate * (me === 'w' ? 1 : -1) > 0;
    return `The engine finds a forced mate for ${mine ? (you ? 'you' : side) : you ? 'your opponent' : other}.`;
  }
  const before = count(start);
  const after = count(end);
  const gone = (color: 'w' | 'b') => {
    const list: Kind[] = [];
    let extra = 0;
    for (const k of KINDS) {
      const ch = color === 'w' ? k.toUpperCase() : k;
      const d = (before[ch] ?? 0) - (after[ch] ?? 0);
      for (let i = 0; i < d; i++) list.push(k);
      if (d < 0) extra += -d * VALUE[k];
    }
    return { list, extra };
  };
  const mine = gone(me);
  const theirs = gone(me === 'w' ? 'b' : 'w');
  const value = (l: Kind[]) => l.reduce((s, k) => s + VALUE[k], 0);
  const promoted = mine.extra > 0 || theirs.extra > 0;
  const net = value(theirs.list) - mine.extra - value(mine.list) + theirs.extra;
  const rating = `The engine rates it ${e.cp >= 0 ? '+' : '-'}${(Math.abs(e.cp) / 100).toFixed(1)}, where plus favours White.`;
  if (promoted) {
    const many = `${Math.abs(net)} ${Math.abs(net) === 1 ? 'point' : 'points'} of material ${net > 0 ? 'ahead' : 'behind'}`;
    return `A pawn is promoted in this line. ${net === 0 ? 'Material ends level.' : `By the end ${who} ${you ? 'are' : 'is'} ${many}.`}`;
  }
  if (!mine.list.length && !theirs.list.length) return `No material changes hands in this line. ${rating}`;
  // Like for like cancels out, leaving what the exchanges really cost or won.
  const down = [...mine.list];
  const up = theirs.list.filter((k) => {
    const i = down.indexOf(k);
    if (i >= 0) down.splice(i, 1);
    return i < 0;
  });
  const is = you ? 'are' : 'is';
  if (!down.length && !up.length) return `Pieces are exchanged and material ends level. ${rating}`;
  if (!up.length) return `By the end of this line ${who} ${is} ${phrase(down)} down.`;
  if (!down.length) return `By the end of this line ${who} ${is} ${phrase(up)} up.`;
  const swap = `By the end of this line ${who} ${you ? 'have' : 'has'} given up ${phrase(down)} for ${phrase(up)}.`;
  return net === 0 ? `${swap} The points are level. ${rating}`
    : `${swap} That is ${Math.abs(net)} ${Math.abs(net) === 1 ? 'point' : 'points'} of material ${net > 0 ? 'gained' : 'lost'}.`;
}
