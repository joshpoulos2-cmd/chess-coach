import { Chess, type Move, type PieceSymbol, type Square } from 'chess.js';
import { captureGain, NAME, offset, pvGain, tryMove, VALUE } from './chess';
import type { Analysis } from './engine';

/** Every sentence built here is read off the board. Nothing is guessed. */

type Color = 'w' | 'b';
interface Man { square: Square; type: PieceSymbol }

const OTHER: Record<Color, Color> = { w: 'b', b: 'w' };
const COLOR_NAME: Record<Color, string> = { w: 'White', b: 'Black' };
const STRAIGHT = [[1, 0], [-1, 0], [0, 1], [0, -1]];
const DIAGONAL = [[1, 1], [1, -1], [-1, 1], [-1, -1]];
const AROUND = [...STRAIGHT, ...DIAGONAL];
const slides = (t: PieceSymbol) => (t === 'r' ? STRAIGHT : t === 'b' ? DIAGONAL : t === 'q' ? AROUND : []);

const a = (t: PieceSymbol) => `a ${NAME[t]}`;
const the = (m: Man) => `the ${NAME[m.type]} on ${m.square}`;
const list = (items: string[]) =>
  items.length < 3 ? items.join(' and ') : `${items.slice(0, -1).join(', ')} and ${items.at(-1)}`;

const men = (c: Chess, color: Color): Man[] =>
  c.board().flat().flatMap((p) => (p && p.color === color ? [{ square: p.square, type: p.type }] : []));

/** The same position with `color` to move, for asking what it could do. */
function toMove(c: Chess, color: Color): Chess {
  const f = c.fen().split(' ');
  f[1] = color;
  f[3] = '-';
  return new Chess(f.join(' '), { skipValidation: true });
}

/** First piece met from `from` in a direction. */
function firstOn(c: Chess, from: Square, dir: number[], skip?: Square): (Man & { color: Color }) | null {
  for (let n = 1; n < 8; n++) {
    const sq = offset(dir, from, n);
    if (!sq) return null;
    const p = c.get(sq);
    if (p && sq !== skip) return { square: sq, type: p.type, color: p.color };
  }
  return null;
}

/** Why the king has no way out: who checks, and what covers or fills each square. */
function mateDetail(c: Chess): string {
  const loser = c.turn();
  const king = men(c, loser).find((m) => m.type === 'k')!;
  const man = (sq: Square): Man => ({ square: sq, type: c.get(sq)!.type });
  const checkers = c.attackers(king.square, OTHER[loser]).map(man);
  const own: string[] = [];
  const covered = new Map<Square, string[]>();
  const without = new Chess(c.fen(), { skipValidation: true });
  without.remove(king.square);
  for (const d of AROUND) {
    const sq = offset(d, king.square, 1);
    if (!sq) continue;
    if (c.get(sq)?.color === loser) { own.push(sq); continue; }
    const by = without.attackers(sq, OTHER[loser])[0];
    if (by) covered.set(by, [...(covered.get(by) ?? []), sq]);
  }
  const checking = new Set(checkers.map((x) => x.square));
  const parts = checkers.map((x) => {
    const squares = covered.get(x.square);
    return `${the(x)} gives check${squares ? ` and covers ${list(squares)}` : ''}`;
  });
  for (const [by, squares] of covered) if (!checking.has(by)) parts.push(`${the(man(by))} covers ${list(squares)}`);
  if (own.length) parts.push(`${COLOR_NAME[loser]}'s own pieces fill ${list(own)}`);
  const text = parts.join(', ');
  return `${text[0]!.toUpperCase()}${text.slice(1)}.`;
}

/** Facts about one move, as clauses that follow its name. */
function facts(before: Chess, m: Move): string[] {
  const me = m.color;
  const enemy = OTHER[me];
  const after = new Chess(m.after);
  const piece = m.promotion ?? m.piece;
  const out: string[] = [];
  const at = (sq: Square): Man => ({ square: sq, type: after.get(sq)!.type });
  const loose = (sq: Square) => !after.attackers(sq, enemy).length;
  const enemyKing = men(after, enemy).find((x) => x.type === 'k')!;

  if (m.captured) out.push(m.flags.includes('e') ? 'takes a pawn in passing' : `takes the ${NAME[m.captured]} on ${m.to}`);
  if (m.promotion) out.push(`makes a new ${NAME[m.promotion]}`);
  else if (m.piece === 'p' && m.to[1] === (me === 'w' ? '7' : '2')) out.push('leaves the pawn one step from promotion');

  const checkers = after.inCheck() ? after.attackers(enemyKing.square, me) : [];
  const direct = checkers.includes(m.to);
  if (checkers.length > 1) out.push('checks with two pieces at once');
  else if (checkers.length && !direct && !m.flags.match(/[kq]/)) out.push(`uncovers check from ${the(at(checkers[0]!))}`);

  // What the moved piece now attacks, counting only captures it could really make.
  const reach = toMove(after, me).moves({ square: m.to, verbose: true }).filter((x) => x.captured).map((x) => x.to);
  const targets: Man[] = men(after, enemy).filter((t) =>
    t.type === 'k' ? direct
      : reach.includes(t.square) && (VALUE[t.type] > VALUE[piece] || (t.type !== 'p' && loose(t.square))));
  targets.sort((x, y) => VALUE[y.type] - VALUE[x.type]);

  // A slider's line through one enemy piece to another.
  let line = '';
  const inLine = new Set<Square>();
  for (const d of slides(piece)) {
    const front = firstOn(after, m.to, d);
    if (!front || front.color !== enemy) continue;
    const back = firstOn(after, front.square, d);
    if (!back || back.color !== enemy) continue;
    if (front.type === 'k' && back.type !== 'p') {
      line = `checks ${the(front)} with ${the(back)} behind it`;
    } else if (back.type === 'k' || (VALUE[back.type] > VALUE[front.type] && (VALUE[back.type] > VALUE[piece] || loose(back.square)))) {
      line = `pins ${the(front)} to ${the(back)}`;
    } else if (front.type !== 'p' && back.type !== 'p' && VALUE[front.type] > VALUE[back.type] && VALUE[front.type] > VALUE[piece]) {
      line = `skewers ${the(front)}, with ${the(back)} behind it`;
    } else continue;
    inLine.add(front.square).add(back.square);
    break;
  }

  if (targets.length >= 2) out.push(`forks ${list(targets.map(the))}`);
  else {
    if (direct && !line.startsWith('checks') && checkers.length === 1) out.push('gives check');
    const one = targets[0];
    if (one && one.type !== 'k' && !inLine.has(one.square))
      out.push(`attacks ${loose(one.square) ? `the undefended ${NAME[one.type]} on ${one.square}` : the(one)}`);
  }
  if (line) out.push(line);

  // Lines opened by getting out of the way.
  for (const own of men(after, me)) {
    if (own.square === m.to) continue;
    for (const d of slides(own.type)) {
      const hit = firstOn(after, own.square, d);
      if (!hit || hit.color !== enemy || hit.type === 'k' || hit.type === 'p') continue;
      if (!(VALUE[hit.type] >= VALUE[own.type] || loose(hit.square))) continue;
      const was = firstOn(before, own.square, d);
      if (was?.square !== m.from) continue;
      out.push(`opens the line of ${the(own)} to ${the(hit)}`);
    }
  }

  // Taking a piece that was guarding something we attack.
  if (m.captured && !m.flags.includes('e')) {
    for (const t of men(after, enemy)) {
      if (t.type === 'k' || t.type === 'p' || t.square === m.to || targets.some((x) => x.square === t.square)) continue;
      if (before.attackers(t.square, enemy).includes(m.to) && after.attackers(t.square, me).length) {
        out.push(`removes a defender of ${the(t)}`);
        break;
      }
    }
  }

  if (!after.inCheck()) {
    const mate = toMove(after, me).moves().find((x) => x.endsWith('#'));
    if (mate) out.push(`threatens ${mate.replace('#', '')} mate`);
  }
  return out;
}

function moveSentence(before: Chess, m: Move): string {
  const after = new Chess(m.after);
  if (after.isCheckmate()) return `${m.san} is mate. ${mateDetail(after)}`;
  const found = facts(before, m);
  const free = m.captured && m.captured !== 'p' && !after.moves({ verbose: true }).some((r) => r.to === m.to);
  const what = `${found.length ? `${m.san} ${list(found)}.` : `${m.san} is a quiet move.`}${free ? ' Nothing can take back.' : ''}`;
  return after.moves().length === 1 ? `${what} ${COLOR_NAME[after.turn()]} has only one legal reply.` : what;
}

/** What has changed hands over the line, after cancelling like for like. */
function tally(moves: Move[], me: Color) {
  const got: PieceSymbol[] = [];
  const lost: PieceSymbol[] = [];
  for (const m of moves) {
    const mine = m.color === me;
    if (m.captured) (mine ? got : lost).push(m.captured);
    if (m.promotion) {
      (mine ? got : lost).push(m.promotion);
      (mine ? lost : got).push('p');
    }
  }
  for (let i = got.length - 1; i >= 0; i--) {
    const j = lost.indexOf(got[i]!);
    if (j >= 0) { got.splice(i, 1); lost.splice(j, 1); }
  }
  const big = (x: PieceSymbol, y: PieceSymbol) => VALUE[y] - VALUE[x];
  return { got: got.sort(big), lost: lost.sort(big) };
}

const things = (types: PieceSymbol[]) => {
  const count = new Map<PieceSymbol, number>();
  for (const t of types) count.set(t, (count.get(t) ?? 0) + 1);
  return list([...count].map(([t, n]) => (n === 1 ? a(t) : `${['', '', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight'][n]} ${NAME[t]}s`)));
};
const worth = (types: PieceSymbol[]) => types.reduce((s, t) => s + VALUE[t], 0);

/**
 * What falls next, when it can be proven: after every legal reply you still have a capture that
 * comes out at least two points ahead, counting what the reply itself took.
 */
function mustFall(end: Chess, me: Color): string | null {
  const replies = end.moves({ verbose: true });
  if (!replies.length) return null;
  let targets = men(end, OTHER[me]).filter((t) => t.type !== 'k');
  for (const r of replies) {
    const next = new Chess(r.after);
    const given = r.captured ? VALUE[r.captured] : 0;
    const falls = new Set(next.moves({ verbose: true })
      .filter((m) => m.captured && captureGain(next, m) - given >= 2).map((m) => m.to));
    if (!falls.size) return null;
    targets = targets.filter((t) => falls.has(t.square === r.from ? r.to : t.square));
  }
  const piece = targets.sort((x, y) => VALUE[y.type] - VALUE[x.type])[0];
  return piece ? `The ${NAME[piece.type]} on ${piece.square} cannot be saved.` : `${COLOR_NAME[OTHER[me]]} cannot avoid losing material.`;
}

/**
 * The net of the whole line, including the opponent's move that set it up. Null when the line
 * ends level and nothing further can be proven, so no claim is made.
 */
function result(moves: Move[], me: Color): string | null {
  const { got, lost } = tally(moves, me);
  const end = new Chess(moves.at(-1)!.after);
  // Can the opponent still win something straight back?
  const open = end.moves({ verbose: true }).some((m) => m.captured && captureGain(end, m) > 0);
  if (worth(got) <= worth(lost)) {
    const next = end.turn() === me ? null : mustFall(end, me);
    if (next) return next;
    if (worth(got) === worth(lost)) return null;
  }
  const trade = lost.length ? `${got.length ? things(got) : 'nothing'} for ${things(lost)}` : things(got);
  if (worth(got) > worth(lost)) {
    const queened = moves.some((m) => m.color === me && m.promotion);
    const have = queened ? `You get ${trade}` : `You have taken ${trade}`;
    return open ? `${have} so far, though ${COLOR_NAME[OTHER[me]]} still has a capture that gains material.`
      : queened ? `${have}.` : `You win ${trade}.`;
  }
  return got.length ? `In this line you give up ${things(lost)} for ${things(got)}.` : `In this line you give up ${things(lost)}.`;
}

function playAll(fen: string, ucis: string[]): { before: Chess; move: Move }[] {
  const c = new Chess(fen);
  const out: { before: Chess; move: Move }[] = [];
  for (const u of ucis) {
    const before = new Chess(c.fen());
    const move = tryMove(c, u);
    if (!move) break;
    out.push({ before, move });
  }
  return out;
}

/**
 * A solved line, as played from the puzzle's position (the first move is the opponent's).
 * One sentence per move of yours, then what you come out with.
 */
export function whyLine(fen: string, ucis: string[]): { moves: string[]; result: string | null } {
  const all = playAll(fen, ucis);
  const mine = all.filter((_, i) => i % 2 === 1);
  if (!mine.length) return { moves: [], result: null };
  const mated = new Chess(all.at(-1)!.move.after).isCheckmate();
  return {
    moves: mine.map((x) => moveSentence(x.before, x.move)),
    result: mated ? null : result(all.map((x) => x.move), mine[0]!.move.color),
  };
}

export interface Refutation { text: string; arrow?: { from: string; to: string } }

/**
 * Why a wrong move falls short. `solution` is the rest of the right line from `fen`;
 * `found` is the engine's look at the position after the wrong move.
 */
export function whyNot(fen: string, wrong: string, solution: string[], found: Analysis): Refutation {
  const chess = new Chess(fen);
  const me = chess.turn();
  const them = COLOR_NAME[OTHER[me]];
  const played = tryMove(chess, wrong);
  if (!played) return { text: 'That move is not possible here.' };

  const right = playAll(fen, solution);
  const first = right[0]?.move;
  const mates = right.length > 0 && new Chess(right.at(-1)!.move.after).isCheckmate();
  const net = first ? tally(right.map((x) => x.move), me) : { got: [], lost: [] };
  const gain = worth(net.got) > worth(net.lost) ? `, which wins ${things(net.got)}${net.lost.length ? ` for ${things(net.lost)}` : ''}` : '';
  const missed = first ? `${first.san}${mates ? ', which leads to mate' : gain}` : 'the best move';

  if (chess.isStalemate()) return { text: `${played.san} is stalemate, so only a draw. It misses ${missed}.` };
  if (chess.isDraw()) return { text: `${played.san} only draws. It misses ${missed}.` };

  const pv = found.lines[0]?.pv ?? [found.best];
  const reply = pv[0] ? tryMove(new Chess(chess.fen()), pv[0]) : null;
  if (!reply) return { text: `It misses ${missed}.` };
  const arrow = { from: reply.from, to: reply.to };
  const sign = me === 'w' ? 1 : -1;

  if (found.mate !== null && found.mate * sign < 0) {
    const n = Math.abs(found.mate);
    return { arrow, text: `${them} answers ${reply.san} and can force mate in ${n}.` };
  }
  const loss = pvGain(chess.fen(), pv) - (played.captured ? VALUE[played.captured] : 0);
  if (loss >= 1 && found.cp * sign < 100) {
    const takes = reply.captured ? ` and takes the ${NAME[reply.captured]} on ${reply.to}` : ' and wins material';
    return { arrow, text: `${them} answers ${reply.san}${takes}. You come out behind.` };
  }
  if (found.cp * sign <= -150) return { arrow, text: `${them} answers ${reply.san} and stands better. It misses ${missed}.` };
  return { arrow, text: `It does not lose, but it misses ${missed}.` };
}
