/**
 * The clue in a position: what a player could have seen before moving. A clue is only given when
 * the solution really uses it and it can be checked on the board; otherwise there is none.
 *
 * `hint` is shown before solving, so it never names a square or one of your pieces.
 * `text` is shown afterwards and may.
 */
import { Chess, type Move, type PieceSymbol, type Square } from 'chess.js';
import { captureGain, exchange, NAME, offset, tryMove, VALUE } from './chess';
import { facts, toMove, type Fact, type Mark } from './why';

type Color = 'w' | 'b';
interface Man { square: Square; type: PieceSymbol; color: Color }

/** What the clue asserts about the board, so that tests can check it independently. */
export type Claim =
  | { t: 'boxed'; free: number }
  | { t: 'backRank'; pawns: Square[] }
  | { t: 'exposed' }
  | { t: 'outnumbered'; mine: Square[]; theirs: Square[] }
  | { t: 'weakSquare'; sq: Square }
  | { t: 'loose'; sq: Square }
  | { t: 'fork'; ply: number; from: Square; targets: Square[] }
  | { t: 'aligned'; ply: number; a: Square; b: Square }
  | { t: 'pinned'; front: Square; back: Square; by: Square }
  | { t: 'overloaded'; d: Square; targets: Square[] }
  | { t: 'defender'; d: Square; target: Square }
  | { t: 'blocks'; slider: Square; blocker: Square; target: Square }
  | { t: 'trapped'; ply: number; sq: Square }
  | { t: 'promotes'; pawn: Square }
  | { t: 'dropped'; sq: Square }
  | { t: 'wins'; sq: Square }
  | { t: 'mateThreat'; from: Square; to: Square }
  | { t: 'attacked'; sq: Square }
  | { t: 'inCheck' }
  | { t: 'threatens'; ply: number }
  | { t: 'oneReply' };

export interface Clue { kind: Claim['t']; hint: string; text: string; marks: Mark[]; claim: Claim }

const OTHER: Record<Color, Color> = { w: 'b', b: 'w' };
const SIDE: Record<Color, string> = { w: 'White', b: 'Black' };
const STRAIGHT = [[1, 0], [-1, 0], [0, 1], [0, -1]];
const DIAGONAL = [[1, 1], [1, -1], [-1, 1], [-1, -1]];
const AROUND = [...STRAIGHT, ...DIAGONAL];
const dirsOf = (t: PieceSymbol) => (t === 'r' ? STRAIGHT : t === 'b' ? DIAGONAL : t === 'q' ? AROUND : []);
const name = (m: { type: PieceSymbol; square: Square }) => `the ${NAME[m.type]} on ${m.square}`;
const list = (items: string[]) =>
  items.length < 3 ? items.join(' and ') : `${items.slice(0, -1).join(', ')} and ${items.at(-1)}`;
const cap = (s: string) => s[0]!.toUpperCase() + s.slice(1);

const men = (c: Chess, color: Color): Man[] =>
  c.board().flat().flatMap((p) => (p && p.color === color ? [{ square: p.square, type: p.type, color }] : []));
const manAt = (c: Chess, square: Square): Man | null => {
  const p = c.get(square);
  return p ? { square, type: p.type, color: p.color } : null;
};
function firstOn(c: Chess, from: Square, dir: number[]): Man | null {
  for (let n = 1; n < 8; n++) {
    const sq = offset(dir, from, n);
    if (!sq) return null;
    const p = manAt(c, sq);
    if (p) return p;
  }
  return null;
}
/** The line both squares are on, with nothing in between. */
function lineBetween(c: Chess, a: Square, b: Square): 'rank' | 'file' | 'diagonal' | null {
  for (const d of AROUND)
    if (firstOn(c, a, d)?.square === b) return d[0] === 0 ? 'file' : d[1] === 0 ? 'rank' : 'diagonal';
  return null;
}

interface Step {
  before: Chess;
  m: Move;
  after: Chess;
  facts: Fact[];
  /** Where an enemy piece now on this square stood at the start, in the position before the move. */
  origin: (sq: Square) => Square;
}

interface Line {
  c: Chess;
  me: Color;
  them: Color;
  king: Man;
  steps: Step[];
  mates: boolean;
  previous?: { fen: string; move: string };
}

function readLine(fen: string, solution: string[], previous?: { fen: string; move: string }): Line | null {
  const c = new Chess(fen);
  const me = c.turn();
  const them = OTHER[me];
  const king = men(c, them).find((m) => m.type === 'k');
  if (!king) return null;
  const walk = new Chess(fen);
  const origins = new Map<Square, Square>();
  const steps: Step[] = [];
  let last: Chess = walk;
  for (let i = 0; i < solution.length; i++) {
    const before = new Chess(walk.fen());
    const m = tryMove(walk, solution[i]!);
    if (!m) break;
    last = walk;
    if (i % 2 === 0) {
      const map = new Map(origins);
      steps.push({ before, m, after: new Chess(m.after), facts: facts(before, m), origin: (sq) => map.get(sq) ?? sq });
    } else {
      const was = origins.get(m.from) ?? m.from;
      origins.delete(m.from);
      origins.set(m.to, was);
    }
  }
  if (!steps.length) return null;
  return { c, me, them, king, steps, mates: last.isCheckmate(), previous };
}

/** Where their king could step: not filled by its own side and not covered. */
export function flights(c: Chess, color: Color) {
  const king = men(c, color).find((m) => m.type === 'k')!;
  const without = new Chess(c.fen(), { skipValidation: true });
  without.remove(king.square);
  const free: Square[] = [];
  const own: Square[] = [];
  const covered: Square[] = [];
  for (const d of AROUND) {
    const sq = offset(d, king.square, 1);
    if (!sq) continue;
    if (c.get(sq)?.color === color) own.push(sq);
    else if (without.attackers(sq, OTHER[color]).length) covered.push(sq);
    else free.push(sq);
  }
  return { king: king.square, free, own, covered };
}

const ring = (from: Square, color: Mark['color'] = 'red'): Mark => ({ from, color });
const arrow = (from: Square, to: Square, color: Mark['color'] = 'green'): Mark => ({ from, to, color });
const clue = (claim: Claim, hint: string, text: string, marks: Mark[]): Clue => ({ kind: claim.t, claim, hint, text, marks });

const isCheck = (s: Step) => s.after.inCheck();
/** What to do about a king, matched to the first move. */
const lookAtKing = (l: Line) =>
  isCheck(l.steps[0]!) ? 'Look for a check.'
    : l.mates ? 'Look for a way to threaten mate.' : 'Look for a move that brings more against it.';

type Finder = (l: Line) => Clue | null;

/** Mating lines: how little room their king has. */
const backRank: Finder = (l) => {
  if (!l.mates) return null;
  const home = l.them === 'w' ? '1' : '8';
  if (l.king.square[1] !== home) return null;
  const f = flights(l.c, l.them);
  if (f.free.length) return null;
  const pawns = f.own.filter((sq) => sq[1] !== home && l.c.get(sq)!.type === 'p');
  const end = l.steps.at(-1)!.after;
  const checker = end.attackers(men(end, l.them).find((m) => m.type === 'k')!.square, l.me)
    .map((sq) => manAt(end, sq)!).find((m) => (m.type === 'r' || m.type === 'q') && m.square[1] === home);
  if (pawns.length < 2 || !checker) return null;
  return clue({ t: 'backRank', pawns },
    `Their king is shut in on the back rank by its own pawns. ${lookAtKing(l)}`,
    `${SIDE[l.them]}'s king on ${l.king.square} has no free square: its own pawns on ${list(pawns)} shut it in on the back rank.`,
    [ring(l.king.square), ...pawns.map((s) => ring(s, 'yellow'))]);
};

const boxed: Finder = (l) => {
  const f = flights(l.c, l.them);
  if (f.free.length > 1) return null;
  const first = l.steps[0]!;
  // Outside a mating line the king only matters if the first move goes after it.
  if (!l.mates && !isCheck(first) && !first.facts.some((x) => x.kind === 'threat')) return null;
  const why = [
    f.own.length ? `its own side fills ${list(f.own)}` : '',
    f.covered.length ? `you cover ${list(f.covered)}` : '',
  ].filter(Boolean).join(', and ');
  const room = f.free.length ? `only one free square, ${f.free[0]}` : 'no free square';
  return clue({ t: 'boxed', free: f.free.length },
    `Their king has ${f.free.length ? 'only one free square' : 'no free square'}. ${lookAtKing(l)}`,
    `${SIDE[l.them]}'s king on ${f.king} has ${room}${why ? `: ${why}` : ''}.`,
    [ring(f.king), ...f.own.map((s) => ring(s, 'yellow')), ...f.covered.map((s) => ring(s))]);
};

const exposed: Finder = (l) => {
  if (!isCheck(l.steps[0]!)) return null;
  const f = flights(l.c, l.them);
  if (f.own.some((sq) => l.c.get(sq)!.type === 'p')) return null;
  return clue({ t: 'exposed' },
    'Their king has no pawn beside it for cover. Look at your checks.',
    `${SIDE[l.them]}'s king on ${f.king} has no pawn next to it, so checks are hard to meet.`,
    [ring(f.king)]);
};

/** How many apart two squares are, counted as a king walks. */
const apart = (a: Square, b: Square) => Math.max(Math.abs(a.charCodeAt(0) - b.charCodeAt(0)), Math.abs(+a[1]! - +b[1]!));

/** More of your pieces bear on the squares round their king than they have close by to defend it. */
const outnumbered: Finder = (l) => {
  if (!l.mates) return null;
  const round = AROUND.flatMap((d) => offset(d, l.king.square, 1) ?? []);
  const mine = men(l.c, l.me).filter((m) => m.type !== 'p' && m.type !== 'k'
    && round.some((sq) => l.c.attackers(sq, l.me).includes(m.square))).map((m) => m.square);
  const theirs = men(l.c, l.them).filter((m) => m.type !== 'p' && m.type !== 'k'
    && apart(m.square, l.king.square) <= 2).map((m) => m.square);
  if (mine.length < 2 || mine.length <= theirs.length) return null;
  const close = theirs.length ? `only ${theirs.length === 1 ? 'one of theirs is' : `${theirs.length} of theirs are`} close by to help`
    : 'none of their pieces is close by to help';
  return clue({ t: 'outnumbered', mine, theirs },
    'You have more pieces aimed at their king than they have around it. Look at every check.',
    `${mine.length} of your pieces aim at squares next to ${SIDE[l.them]}'s king on ${l.king.square}, and ${close}.`,
    [ring(l.king.square), ...mine.map((m) => ring(m, 'green')), ...theirs.map((m) => ring(m, 'yellow'))]);
};

/** A square beside their king that only the king defends, with two of yours aimed at it. */
const weakSquare: Finder = (l) => {
  for (const d of AROUND) {
    const sq = offset(d, l.king.square, 1);
    if (!sq || l.c.get(sq)?.color === l.me) continue;
    const mine = l.c.attackers(sq, l.me);
    const theirs = l.c.attackers(sq, l.them);
    if (mine.length < 2 || theirs.length !== 1 || theirs[0] !== l.king.square) continue;
    if (!l.steps.some((s) => s.m.to === sq && mine.includes(s.origin(s.m.from)))
      && !(l.steps[0]!.m.to === sq && mine.includes(l.steps[0]!.m.from))) continue;
    return clue({ t: 'weakSquare', sq },
      'A square beside their king is defended by the king alone, and you have more than one piece on it.',
      `Only the king defends ${sq}, and ${mine.length === 2 ? 'two' : 'several'} of your pieces aim at it.`,
      [ring(sq), ...mine.map((a) => arrow(a, sq))]);
  }
  return null;
};

/** A piece with no defender that the solution goes on to take where it stands. */
const loose: Finder = (l) => {
  for (let i = 0; i < l.steps.length; i++) {
    const s = l.steps[i]!;
    if (!s.m.captured || s.m.flags.includes('e')) continue;
    const from = s.origin(s.m.to);
    if (from !== s.m.to) continue;
    const p = manAt(l.c, from);
    if (!p || p.color !== l.them || p.type === 'p' || p.type === 'k' || l.c.attackers(from, l.them).length) continue;
    // Taken at once, nothing may be able to take back.
    if (i === 0 && s.after.moves({ verbose: true }).some((r) => r.to === s.m.to)) continue;
    const attackers = l.c.attackers(from, l.me);
    return clue({ t: 'loose', sq: from },
      'One of their pieces has no defender.',
      `${cap(name(p))} has no defender.`,
      [ring(from), ...attackers.map((a) => arrow(a, from))]);
  }
  return null;
};

const fork: Finder = (l) => {
  for (let i = 0; i < l.steps.length; i++) {
    const s = l.steps[i]!;
    const found = s.facts.find((x) => x.kind === 'fork');
    if (!found) continue;
    const targets = found.at.map((sq) => manAt(s.after, sq)!);
    // Only worth saying if the solution goes on to collect one of them.
    if (!l.steps.slice(i + 1).some((x) => targets.some((t) => t.type !== 'k' && x.m.captured === t.type))) continue;
    const king = targets.some((t) => t.type === 'k');
    const hint = king
      ? 'Their king and another piece can be hit by one move.'
      : 'Two of their pieces can be hit by one move.';
    const claim: Claim = { t: 'fork', ply: i, from: s.m.to, targets: found.at };
    if (i === 0) return clue(claim, hint, `${cap(list(targets.map(name)))} can all be hit from ${s.m.to}.`.replace('can all', targets.length === 2 ? 'can both' : 'can all'),
      found.at.map((t) => arrow(s.m.to, t)));
    return clue(claim, hint,
      `Once the way is prepared, one move to ${s.m.to} hits ${list(targets.map((t) => `the ${NAME[t.type]}`))} together.`,
      found.at.map((t) => ring(s.origin(t))));
  }
  return null;
};

/** A pin, skewer or check through: two of their pieces on one line. */
const aligned: Finder = (l) => {
  for (let i = 0; i < l.steps.length; i++) {
    const s = l.steps[i]!;
    const found = s.facts.find((x) => x.kind === 'pin' || x.kind === 'skewer' || x.kind === 'through');
    if (!found) continue;
    const [a, b] = found.at as [Square, Square];
    const front = manAt(s.after, a)!;
    const back = manAt(s.after, b)!;
    if (front.type === 'p' && back.type !== 'k') continue;
    // A check through or a skewer has to collect something afterwards.
    if (found.kind !== 'pin' && !l.steps.slice(i + 1).some((x) => x.m.captured === front.type || x.m.captured === back.type)) continue;
    const [oa, ob] = [s.origin(a), s.origin(b)];
    // "Already on one line" only if neither has moved since the start.
    const was = oa === a && ob === b && manAt(l.c, a)?.type === front.type && manAt(l.c, b)?.type === back.type
      ? lineBetween(l.c, a, b) : null;
    if (was) {
      return clue({ t: 'aligned', ply: 0, a: oa, b: ob },
        'Two of their pieces stand on one line with nothing between them.',
        `${cap(name(front))} and ${name(back)} stand on one ${was} with nothing between them.`,
        [ring(oa), ring(ob), arrow(oa, ob, 'yellow')]);
    }
    return clue({ t: 'aligned', ply: i, a, b },
      'Two of their pieces can be caught on one line.',
      `The line brings the ${NAME[front.type]} to ${a} and the ${NAME[back.type]} to ${b}, on one ${lineBetween(s.after, a, b)}.`,
      [ring(oa), ring(ob)]);
  }
  return null;
};

/** One of their pieces already pinned by yours, where the solution profits from it. */
const pinned: Finder = (l) => {
  for (const s of men(l.c, l.me)) {
    for (const d of dirsOf(s.type)) {
      const front = firstOn(l.c, s.square, d);
      if (!front || front.color !== l.them || front.type === 'k') continue;
      const back = firstOn(l.c, front.square, d);
      if (!back || back.color !== l.them) continue;
      if (!(back.type === 'k' || (VALUE[back.type] > VALUE[front.type] && VALUE[back.type] > VALUE[s.type]))) continue;
      const used = l.steps.some((x) => (x.m.captured && x.origin(x.m.to) === front.square)
        // Moving where the pinned piece only seems to guard.
        || (back.type === 'k' && l.c.attackers(x.m.to, l.them).includes(front.square))
        || x.facts.some((f) => (f.kind === 'attack' || f.kind === 'fork') && f.at.some((sq) => x.origin(sq) === front.square)));
      if (!used) continue;
      return clue({ t: 'pinned', front: front.square, back: back.square, by: s.square },
        'One of their pieces is pinned: moving it would expose something bigger.',
        `${cap(name(front))} is pinned: your ${NAME[s.type]} on ${s.square} looks through it at ${name(back)}.`,
        [ring(front.square), arrow(s.square, back.square, 'yellow')]);
    }
  }
  return null;
};

/** Squares of theirs that only one piece defends, keyed by that piece. */
function soleDefended(c: Chess, me: Color, them: Color): Map<Square, Man[]> {
  const out = new Map<Square, Man[]>();
  for (const t of men(c, them)) {
    if (t.type === 'k' || !c.attackers(t.square, me).length) continue;
    const by = c.attackers(t.square, them);
    if (by.length === 1) out.set(by[0]!, [...(out.get(by[0]!) ?? []), t]);
  }
  return out;
}

const overloaded: Finder = (l) => {
  for (const [d, targets] of soleDefended(l.c, l.me, l.them)) {
    if (targets.length < 2) continue;
    const guard = manAt(l.c, d)!;
    const taken = l.steps.map((x) => (x.m.captured ? x.origin(x.m.to) : null));
    const used = taken.includes(d) || targets.some((t) => taken.includes(t.square));
    if (!used) continue;
    const two = targets.slice(0, 2);
    return clue({ t: 'overloaded', d, targets: two.map((t) => t.square) },
      'One of their pieces has two things to defend at once.',
      `${cap(name(guard))} is the only defender of both ${list(two.map(name))}.`,
      [ring(d, 'yellow'), ...two.map((t) => arrow(d, t.square, 'yellow'))]);
  }
  return null;
};

/** The solution gets rid of a sole defender and then takes what it guarded. */
const defender: Finder = (l) => {
  for (let j = 1; j < l.steps.length; j++) {
    const s = l.steps[j]!;
    if (!s.m.captured) continue;
    const target = s.origin(s.m.to);
    const t = manAt(l.c, target);
    if (!t || t.color !== l.them) continue;
    const by = l.c.attackers(target, l.them);
    if (by.length !== 1) continue;
    const d = by[0]!;
    const guard = manAt(l.c, d)!;
    // Gone by the time the target falls: taken, or pulled off its square.
    const now = men(s.before, l.them).find((m) => s.origin(m.square) === d);
    if (now && now.square === d) continue;
    return clue({ t: 'defender', d, target },
      'One of their pieces is the only thing holding another. Think about removing it or pulling it away.',
      `${cap(name(guard))} is the only defender of ${name(t)}.`,
      [ring(d, 'yellow'), arrow(d, target, 'yellow')]);
  }
  return null;
};

/** Your own piece stands between your slider and something worth hitting. */
const blocks: Finder = (l) => {
  const s = l.steps[0]!;
  const found = s.facts.find((x) => x.kind === 'open' || x.kind === 'uncover' || x.kind === 'double');
  if (!found?.by) return null;
  const slider = manAt(l.c, found.by)!;
  const target = manAt(l.c, found.at[0]!);
  const blocker = manAt(l.c, s.m.from)!;
  if (!target || target.color !== l.them) return null;
  return clue({ t: 'blocks', slider: slider.square, blocker: blocker.square, target: target.square },
    'One of your pieces is standing in the way of another. Moving it opens an attack.',
    `Your ${NAME[blocker.type]} on ${blocker.square} stands between your ${NAME[slider.type]} on ${slider.square} and ${name(target)}.`,
    [ring(blocker.square, 'yellow'), arrow(slider.square, target.square, 'yellow')]);
};

/** No legal square for the piece that does not lose material. */
function noSafeSquare(c: Chess, sq: Square): boolean {
  const p = manAt(c, sq)!;
  const own = toMove(c, p.color);
  if (own.inCheck()) return false;
  return own.moves({ square: sq, verbose: true }).every((m) => {
    const next = new Chess(m.after);
    return exchange(next, m.to) > (m.captured ? VALUE[m.captured] : 0);
  });
}

const trapped: Finder = (l) => {
  for (let i = 0; i < l.steps.length; i++) {
    const s = l.steps[i]!;
    if (s.after.inCheck()) continue;
    for (const f of s.facts) {
      if (f.kind !== 'attack') continue;
      const sq = f.at[0]!;
      const piece = manAt(s.after, sq)!;
      if (piece.type === 'p' || !noSafeSquare(s.after, sq)) continue;
      // The solution has to collect it.
      if (!l.steps.slice(i + 1).some((x) => x.m.captured === piece.type)) continue;
      return clue({ t: 'trapped', ply: i, sq },
        'One of their pieces has nowhere safe to go.',
        i === 0
          ? `${cap(name(piece))} has no safe square to run to once it is attacked.`
          : `The ${NAME[piece.type]} ends up on ${sq} with no safe square.`,
        [ring(s.origin(sq))]);
    }
  }
  return null;
};

const promotes: Finder = (l) => {
  const s = l.steps.find((x) => x.m.promotion);
  if (!s) return null;
  // Follow your pawn back to where it stands now.
  let sq = s.m.from;
  for (let i = l.steps.indexOf(s) - 1; i >= 0; i--) if (l.steps[i]!.m.to === sq) sq = l.steps[i]!.m.from;
  if (manAt(l.c, sq)?.type !== 'p') return null;
  const goal = (sq[0]! + (l.me === 'w' ? '8' : '1')) as Square;
  const what = s.m.promotion === 'q' ? 'queen' : NAME[s.m.promotion as PieceSymbol];
  return clue({ t: 'promotes', pawn: sq },
    s.m.promotion === 'q' ? 'A new queen is within reach.' : 'Something can reach the last rank, and the choice of new piece matters.',
    `Your pawn on ${sq} is close enough to become a ${what}.`,
    [arrow(sq, goal, 'yellow')]);
};

/** Their last move took away a defender. */
const dropped: Finder = (l) => {
  if (!l.previous) return null;
  const old = new Chess(l.previous.fen);
  const from = l.previous.move.slice(0, 2) as Square;
  const to = l.previous.move.slice(2, 4) as Square;
  for (const t of men(l.c, l.them)) {
    if (t.type === 'k' || t.type === 'p' || l.c.attackers(t.square, l.them).length) continue;
    const was = t.square === to ? from : t.square;
    if (!old.attackers(was, l.them).length) continue;
    const used = l.steps.some((x) => (x.m.captured && x.origin(x.m.to) === t.square)
      || x.facts.some((f) => (f.kind === 'attack' || f.kind === 'fork') && f.at.some((sq) => x.origin(sq) === t.square)));
    if (!used) continue;
    return clue({ t: 'dropped', sq: t.square },
      'Their last move left something without a defender.',
      `${SIDE[l.them]}'s last move left ${name(t)} with no defender.`,
      [ring(t.square), arrow(from, to, 'yellow')]);
  }
  return null;
};

const wins: Finder = (l) => {
  const s = l.steps[0]!;
  if (!s.m.captured || captureGain(l.c, s.m) < 1) return null;
  const sq = s.m.to;
  const piece = s.m.flags.includes('e') ? null : manAt(l.c, sq);
  if (!piece) return null;
  const safe = !l.c.attackers(sq, l.them).length;
  return clue({ t: 'wins', sq },
    safe ? 'Something of theirs can be taken for nothing.'
      : 'There is a capture that wins material. Count attackers and defenders.',
    safe ? `${cap(name(piece))} has no defender.` : `Taking ${name(piece)} wins material, even after they take back.`,
    [ring(sq), ...l.c.attackers(sq, l.me).map((a) => arrow(a, sq))]);
};

const mateThreat: Finder = (l) => {
  if (l.c.inCheck()) return null;
  const threat = toMove(l.c, l.them).moves({ verbose: true }).find((m) => m.san.endsWith('#'));
  if (!threat) return null;
  return clue({ t: 'mateThreat', from: threat.from, to: threat.to },
    'They are threatening mate. Stop it, or strike first.',
    `${SIDE[l.them]} is threatening ${threat.san.replace('#', '')} mate, so your move has to be faster or stop it.`,
    [arrow(threat.from, threat.to, 'red')]);
};

const attacked: Finder = (l) => {
  if (l.c.inCheck()) return null;
  const from = l.steps[0]!.m.from;
  const p = manAt(l.c, from)!;
  if (p.type === 'p' || p.type === 'k' || exchange(toMove(l.c, l.them), from) < 2) return null;
  return clue({ t: 'attacked', sq: from },
    'One of your pieces is under attack. Find the best thing it can do.',
    `Your ${NAME[p.type]} on ${from} is under attack, so it has to act now.`,
    [ring(from), ...l.c.attackers(from, l.them).map((a) => arrow(a, from, 'red'))]);
};

const inCheck: Finder = (l) => {
  if (!l.c.inCheck()) return null;
  const mine = men(l.c, l.me).find((m) => m.type === 'k')!.square;
  return clue({ t: 'inCheck' },
    'You are in check. Choose your way out with care, because it matters what it does next.',
    `You start in check and have ${l.c.moves().length === 1 ? 'only one legal move' : `${l.c.moves().length} legal moves`}.`,
    l.c.attackers(mine, l.them).map((a) => arrow(a, mine, 'red')));
};

/** A move of yours that sets up a mate threat. */
const threatens: Finder = (l) => {
  for (let i = 0; i < l.steps.length; i++) {
    const found = l.steps[i]!.facts.find((x) => x.kind === 'threat');
    if (!found) continue;
    const at = found.at[0]!;
    return clue({ t: 'threatens', ply: i },
      'Their king can be put under a mate threat. Look for a move that makes one.',
      `${SIDE[l.them]}'s king on ${l.king.square} can be threatened with mate on ${at}.`,
      [ring(l.king.square), ring(at, 'yellow')]);
  }
  return null;
};

const oneReply: Finder = (l) => {
  const s = l.steps[0]!;
  if (!s.after.inCheck() || s.after.moves().length !== 1) return null;
  return clue({ t: 'oneReply' },
    'There is a check they can only answer one way.',
    `You have a check that leaves ${SIDE[l.them]} only one legal reply.`,
    [ring(l.king.square)]);
};

/** Most telling first. */
const ORDER: Finder[] = [
  backRank, (l) => (l.mates ? weakSquare(l) ?? boxed(l) : null), loose, fork, trapped, aligned, overloaded, defender, pinned, blocks,
  promotes, dropped, (l) => (l.mates ? exposed(l) ?? outnumbered(l) : null), wins, mateThreat, weakSquare, boxed, threatens, attacked,
  exposed, oneReply, inCheck,
];

/** The puzzle's own theme decides between clues that are all true. */
const BY_THEME: Record<string, Finder[]> = {
  backRankMate: [backRank], smotheredMate: [boxed], fork: [fork], pin: [pinned, aligned], skewer: [aligned],
  hangingPiece: [loose, wins], trappedPiece: [trapped], discoveredAttack: [blocks], doubleCheck: [blocks],
  capturingDefender: [defender, overloaded], deflection: [overloaded, defender], promotion: [promotes],
};

export function findClue(
  fen: string, solution: string[], previous?: { fen: string; move: string }, themes: string[] = [],
): Clue | null {
  const line = readLine(fen, solution, previous);
  if (!line) return null;
  for (const find of [...themes.flatMap((t) => BY_THEME[t] ?? []), ...ORDER]) {
    const found = find(line);
    if (found) return found;
  }
  return null;
}

/** The first hint: the clue's, or failing that only the kind of move to look at. */
export function lookFor(fen: string, solution: string[], previous?: { fen: string; move: string }, themes?: string[]): string {
  const found = findClue(fen, solution, previous, themes);
  if (found) return found.hint;
  const c = new Chess(fen);
  const m = tryMove(c, solution[0]!);
  if (m && c.inCheck()) return 'Start with your checks.';
  if (m?.captured) return 'Start with your captures.';
  return 'It is not a check or a capture. Look for a calm move that makes a threat or stops theirs.';
}
