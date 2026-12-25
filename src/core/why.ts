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
export function toMove(c: Chess, color: Color): Chess {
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

/** Something drawn on the board. Without `to` it rings a square. */
export interface Mark { from: string; to?: string; color?: 'green' | 'red' | 'blue' | 'yellow' }

export type FactKind = 'takes' | 'promotes' | 'near' | 'double' | 'uncover' | 'fork' | 'check' | 'attack' | 'pin' | 'skewer' | 'through' | 'open' | 'defender' | 'threat';
export interface Fact {
  kind: FactKind;
  /** A clause that follows the move's name. */
  text: string;
  marks: Mark[];
  /** The enemy squares it is about (for a pin or skewer, front then back). */
  at: Square[];
  /** The slider behind an uncovered check or an opened line. */
  by?: Square;
}

/** Facts about one move. */
export function facts(before: Chess, m: Move): Fact[] {
  const me = m.color;
  const enemy = OTHER[me];
  const after = new Chess(m.after);
  const piece = m.promotion ?? m.piece;
  const out: Fact[] = [];
  const add = (kind: FactKind, text: string, marks: Mark[] = [], squares: Square[] = [], by?: Square) =>
    out.push({ kind, text, marks, at: squares, by });
  const arrow = (from: Square, to: Square, color: Mark['color'] = 'green'): Mark => ({ from, to, color });
  const at = (sq: Square): Man => ({ square: sq, type: after.get(sq)!.type });
  const loose = (sq: Square) => !after.attackers(sq, enemy).length;
  const enemyKing = men(after, enemy).find((x) => x.type === 'k')!;

  if (m.captured) add('takes', m.flags.includes('e') ? 'takes a pawn in passing' : `takes the ${NAME[m.captured]} on ${m.to}`,
    [{ from: m.to, color: 'green' }], [m.to]);
  if (m.promotion) add('promotes', `makes a new ${NAME[m.promotion]}`, [{ from: m.to, color: 'green' }]);
  else if (m.piece === 'p' && m.to[1] === (me === 'w' ? '7' : '2')) {
    const queen = (m.to[0]! + (me === 'w' ? '8' : '1')) as Square;
    add('near', 'leaves the pawn one step from promotion', [arrow(m.to, queen, 'yellow')]);
  }

  const checkers = after.inCheck() ? after.attackers(enemyKing.square, me) : [];
  const direct = checkers.includes(m.to);
  const checkMarks = checkers.map((sq) => arrow(sq, enemyKing.square, 'red'));
  if (checkers.length > 1) add('double', 'checks with two pieces at once', checkMarks, [enemyKing.square], checkers.find((sq) => sq !== m.to));
  else if (checkers.length && !direct && !m.flags.match(/[kq]/))
    add('uncover', `uncovers check from ${the(at(checkers[0]!))}`, checkMarks, [enemyKing.square], checkers[0]);

  // What the moved piece now attacks, counting only captures it could really make.
  const reach = toMove(after, me).moves({ square: m.to, verbose: true }).filter((x) => x.captured).map((x) => x.to);
  const targets: Man[] = men(after, enemy).filter((t) =>
    t.type === 'k' ? direct
      : reach.includes(t.square) && (VALUE[t.type] > VALUE[piece] || (t.type !== 'p' && loose(t.square))));
  targets.sort((x, y) => VALUE[y.type] - VALUE[x.type]);

  // A slider's line through one enemy piece to another.
  let line: Fact | null = null;
  const inLine = new Set<Square>();
  for (const d of slides(piece)) {
    const front = firstOn(after, m.to, d);
    if (!front || front.color !== enemy) continue;
    const back = firstOn(after, front.square, d);
    if (!back || back.color !== enemy) continue;
    // A pawn can still step along its own file, so a line down that file pins nothing.
    if (front.type === 'p' && d[0] === 0) continue;
    let kind: FactKind;
    let text: string;
    if (front.type === 'k' && back.type !== 'p') {
      kind = 'through';
      text = `checks ${the(front)} with ${the(back)} behind it`;
    } else if (back.type === 'k' || (VALUE[back.type] > VALUE[front.type] && (VALUE[back.type] > VALUE[piece] || loose(back.square)))) {
      kind = 'pin';
      text = `pins ${the(front)} to ${the(back)}`;
    } else if (front.type !== 'p' && back.type !== 'p' && VALUE[front.type] > VALUE[back.type] && VALUE[front.type] > VALUE[piece]) {
      kind = 'skewer';
      text = `skewers ${the(front)}, with ${the(back)} behind it`;
    } else continue;
    line = { kind, text, at: [front.square, back.square], marks: [arrow(m.to, back.square), { from: front.square, color: 'red' }] };
    inLine.add(front.square).add(back.square);
    break;
  }

  if (targets.length >= 2)
    add('fork', `forks ${list(targets.map(the))}`, targets.map((t) => arrow(m.to, t.square)), targets.map((t) => t.square));
  else {
    if (direct && line?.kind !== 'through' && checkers.length === 1) add('check', 'gives check', checkMarks, [enemyKing.square]);
    const one = targets[0];
    if (one && one.type !== 'k' && !inLine.has(one.square))
      add('attack', `attacks ${loose(one.square) ? `the undefended ${NAME[one.type]} on ${one.square}` : the(one)}`,
        [arrow(m.to, one.square)], [one.square]);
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
      add('open', `opens the line of ${the(own)} to ${the(hit)}`, [arrow(own.square, hit.square)], [hit.square], own.square);
    }
  }

  // Taking a piece that was guarding something we attack.
  if (m.captured && !m.flags.includes('e')) {
    for (const t of men(after, enemy)) {
      if (t.type === 'k' || t.type === 'p' || t.square === m.to || targets.some((x) => x.square === t.square)) continue;
      if (before.attackers(t.square, enemy).includes(m.to) && after.attackers(t.square, me).length) {
        add('defender', `removes a defender of ${the(t)}`, [{ from: t.square, color: 'red' }], [t.square]);
        break;
      }
    }
  }

  if (!after.inCheck()) {
    const mate = toMove(after, me).moves({ verbose: true }).find((x) => x.san.endsWith('#'));
    if (mate) add('threat', `threatens ${mate.san.replace('#', '')} mate`, [arrow(mate.from, mate.to, 'yellow')], [mate.to]);
  }
  return out;
}

/** Checker, covered squares and own pieces in the way. */
function mateMarks(c: Chess): Mark[] {
  const loser = c.turn();
  const king = men(c, loser).find((m) => m.type === 'k')!;
  const marks: Mark[] = c.attackers(king.square, OTHER[loser]).map((sq) => ({ from: sq, to: king.square, color: 'red' }));
  const without = new Chess(c.fen(), { skipValidation: true });
  without.remove(king.square);
  for (const d of AROUND) {
    const sq = offset(d, king.square, 1);
    if (!sq) continue;
    if (c.get(sq)?.color === loser) marks.push({ from: sq, color: 'yellow' });
    else if (without.attackers(sq, OTHER[loser]).length) marks.push({ from: sq, color: 'red' });
  }
  return marks;
}

const home = (sq: string, me: Color) => (me === 'w' ? Number(sq[1]) : 9 - Number(sq[1]));

export function passed(c: Chess, sq: Square, me: Color): boolean {
  const f = sq.charCodeAt(0);
  return !men(c, OTHER[me]).some((p) => p.type === 'p' && Math.abs(p.square.charCodeAt(0) - f) <= 1 && home(p.square, me) > home(sq, me))
    && !men(c, me).some((p) => p.type === 'p' && p.square.charCodeAt(0) === f && home(p.square, me) > home(sq, me));
}

/** The mate the other side would give if it were their turn, stopped by this move. */
export function stopsMate(before: Chess, m: Move): string {
  if (before.inCheck()) return '';
  // Name the queen if several pieces would mate, not an underpromotion.
  const mates = toMove(before, OTHER[m.color]).moves().filter((s) => s.endsWith('#'));
  const mate = mates.find((s) => !/=[RBN]/.test(s)) ?? mates[0];
  if (!mate || new Chess(m.after).moves().some((s) => s.endsWith('#'))) return '';
  return `stops ${mate.replace('#', '')} mate`;
}

/** What a move with no check or capture can still be shown to do, as clauses after its name. */
export function points(before: Chess, m: Move): string[] {
  const me = m.color;
  const enemy = OTHER[me];
  const after = new Chess(m.after);
  const out: string[] = [];
  const stop = stopsMate(before, m);
  if (stop) out.push(stop);
  // Safe to stand there: nothing can take the piece and come out ahead.
  const safe = !after.moves({ verbose: true }).some((r) => r.to === m.to && captureGain(after, r) > 0);
  if (!safe || m.captured) return out;
  if (!after.inCheck()) {
    const pawn = toMove(after, me).moves({ square: m.to, verbose: true })
      .find((x) => x.captured === 'p' && !after.attackers(x.to, enemy).length && !before.attackers(x.to, me).includes(m.from));
    if (pawn) out.push(`attacks the undefended pawn on ${pawn.to}`);
  }
  if (m.piece === 'p' && !m.promotion && home(m.to, me) >= 4 && passed(after, m.to, me)) out.push('pushes the passed pawn');
  // Last, so that nothing runs on after its own "so".
  if (m.piece === 'k' && after.board().flat().every((p) => !p || p.type === 'k' || p.type === 'p')) {
    const them = men(after, enemy).find((p) => p.type === 'k')!.square;
    const df = Math.abs(them.charCodeAt(0) - m.to.charCodeAt(0));
    const dr = Math.abs(Number(them[1]) - Number(m.to[1]));
    if (df + dr === 2 && (!df || !dr)) out.push('takes the opposition, so the other king cannot come closer');
  }
  return out;
}

/** What the other side cannot prevent, checked against every legal reply. */
export function forced(m: Move): string | null {
  const after = new Chess(m.after);
  const replies = after.moves({ verbose: true });
  if (!replies.length || after.inCheck()) return null;
  if (replies.every((r) => new Chess(r.after).moves().some((s) => s.endsWith('#')))) return 'Every reply allows mate next move.';
  const queens = replies.every((r) => new Chess(r.after).moves({ verbose: true })
    .some((q) => q.promotion === 'q' && !new Chess(q.after).moves({ verbose: true }).some((x) => x.to === q.to)));
  if (queens) return 'Nothing can stop the pawn from becoming a queen.';
  return mustFall(after, m.color);
}

function moveSentence(before: Chess, m: Move): { text: string; marks: Mark[] } {
  const after = new Chess(m.after);
  if (after.isCheckmate()) return { text: `${m.san} is mate. ${mateDetail(after)}`, marks: mateMarks(after) };
  const found = facts(before, m);
  const free = m.captured && m.captured !== 'p' && !after.moves({ verbose: true }).some((r) => r.to === m.to);
  const does = found.map((f) => f.text);
  const stop = stopsMate(before, m);
  if (stop) does.push(stop);
  else if (!does.length) does.push(...points(before, m).slice(0, 2));
  // With nothing certain to say about a quiet move, only the move is named.
  const proven = found.length ? null : forced(m);
  const first = does.length ? `${m.san} ${list(does)}.` : proven ? `${m.san}.` : `You play ${m.san}.`;
  const what = `${first}${proven ? ` ${proven}` : ''}${free ? ' Nothing can take back.' : ''}`;
  const text = after.moves().length === 1 ? `${what} ${COLOR_NAME[after.turn()]} has only one legal reply.` : what;
  return { text, marks: found.flatMap((f) => f.marks) };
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
 * The net of the whole line, including the opponent's move that set it up, except that only what
 * goes after that move counts as given up. Null when there is nothing to claim.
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
    // What their best capture would take back from that.
    const back = Math.max(0, ...end.moves({ verbose: true }).filter((m) => m.captured).map((m) => captureGain(end, m)));
    const kept = worth(got) - worth(lost) - back;
    const them = COLOR_NAME[OTHER[me]];
    const queened = moves.some((m) => m.color === me && m.promotion);
    const have = queened ? `You get ${trade}` : `You have taken ${trade}`;
    if (open && kept <= 0) return `${have} so far, though ${them} can still win ${kept ? 'back more than that' : 'it all back'}.`;
    if (open && kept === 1) return `${have}, and stay ahead even after ${them}'s best capture.`;
    return queened ? `${have}.` : `You win ${trade}.`;
  }
  // The first move is the other side's: what it took was gone before you had a say.
  const own = tally(moves.slice(1), me);
  if (worth(own.got) >= worth(own.lost)) return null;
  return own.got.length ? `In this line you give up ${things(own.lost)} for ${things(own.got)}.` : `In this line you give up ${things(own.lost)}.`;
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

/** Only what has changed hands over a line that does not end in mate: quick enough to ask of every puzzle. */
export function lineResult(fen: string, ucis: string[]): { mated: boolean; result: string | null } {
  const all = playAll(fen, ucis);
  const mated = !!all.length && new Chess(all.at(-1)!.move.after).isCheckmate();
  return { mated, result: mated || all.length < 2 ? null : result(all.map((x) => x.move), all[1]!.move.color) };
}

/**
 * A solved line, as played from the puzzle's position (the first move is the opponent's).
 * One sentence per move of yours, then what you come out with.
 */
export function whyLine(fen: string, ucis: string[]): { moves: string[]; marks: Mark[][]; result: string | null; reason: string } {
  const all = playAll(fen, ucis);
  const mine = all.filter((_, i) => i % 2 === 1);
  if (!mine.length) return { moves: [], marks: [], result: null, reason: '' };
  const mated = new Chess(all.at(-1)!.move.after).isCheckmate();
  const said = mine.map((x) => moveSentence(x.before, x.move));
  // The opposition is explained once; after that it is only kept.
  const taken = said.findIndex((x) => x.text.includes('takes the opposition'));
  return {
    moves: said.map((x, i) => (taken >= 0 && i > taken ? x.text.replace('takes the opposition, so the other king cannot come closer', 'keeps the opposition') : x.text)),
    marks: said.map((x) => x.marks),
    result: mated ? null : result(all.map((x) => x.move), mine[0]!.move.color),
    reason: mated || all.length % 2 ? '' : hanging(mine.at(-1)!, said.at(-1)!.text),
  };
}

/** What is still to come from the last move, when the board proves it and the move's sentence has not said it. */
function hanging({ before, move }: { before: Chess; move: Move }, told: string): string {
  const mate = facts(before, move).find((f) => f.kind === 'threat' && f.text.endsWith(' mate'));
  if (mate) return told.includes(mate.text) ? '' : `You are threatening ${mate.text.slice('threatens '.length)}.`;
  const sure = forced(move);
  return sure && !told.includes(sure) ? sure : '';
}

export interface Refutation { text: string; arrow?: { from: string; to: string } }

/**
 * Why a wrong move falls short. `solution` is the rest of the right line from `fen`;
 * `found` is the engine's look at the position after the wrong move.
 */
export function whyNot(fen: string, wrong: string, solution: string[], found: Analysis, hideAnswer = false): Refutation {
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
  // While the puzzle is still open the answer is never named.
  const misses = hideAnswer ? 'There is something stronger here.' : `It misses ${missed}.`;

  if (chess.isStalemate()) return { text: `${played.san} is stalemate, so only a draw. ${misses}` };
  if (chess.isDraw()) return { text: `${played.san} only draws. ${misses}` };

  const pv = found.lines[0]?.pv ?? [found.best];
  const reply = pv[0] ? tryMove(new Chess(chess.fen()), pv[0]) : null;
  if (!reply) return { text: misses };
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
  if (found.cp * sign <= -150) return { arrow, text: `${them} answers ${reply.san} and stands better. ${misses}` };
  return { arrow, text: hideAnswer ? `It does not lose, but ${misses.toLowerCase()}` : `It does not lose, but it misses ${missed}.` };
}
