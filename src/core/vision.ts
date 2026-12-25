import { Chess, type Move, type PieceSymbol, type Square } from 'chess.js';
import { exchange, NAME, offset, VALUE } from './chess';
import { nullMove } from './live';

/** Plain board facts for the trainers. Everything here is computed, never guessed. */

type Side = 'w' | 'b';
export const other = (s: Side): Side => (s === 'w' ? 'b' : 'w');
export const SIDE_NAME: Record<Side, string> = { w: 'White', b: 'Black' };

// ---------- Checks, captures and threats ----------

export type ForcingKind = 'check' | 'capture' | 'threat';
export interface Forcing { from: Square; to: Square; san: string; kinds: ForcingKind[]; /** What a threat would do next. */ why?: string }

const mateInOne = (c: Chess) => c.moves({ verbose: true }).find((m) => m.san.endsWith('#'));

/** Material the side to move can take on each square, for squares where it comes out ahead. */
function winnable(c: Chess): Map<Square, number> {
  const out = new Map<Square, number>();
  for (const m of c.moves({ verbose: true })) {
    if (!m.captured || out.has(m.to)) continue;
    const gain = exchange(c, m.to);
    if (gain > 0) out.set(m.to, gain);
  }
  return out;
}

/**
 * Every check, capture and threat for the side to move in `fen`, one per from and to.
 * A threat is a quiet move after which, if the other side did nothing, you could mate at once
 * or make a capture that wins material which you could not win before it.
 */
export function forcingMoves(fen: string, kinds: ForcingKind[]): Forcing[] {
  const c = new Chess(fen);
  const found = new Map<string, Forcing>();
  const threats = kinds.includes('threat') && !c.inCheck();
  const had = threats ? winnable(c) : new Map<Square, number>();
  const hadMate = threats && !!mateInOne(c);
  for (const m of c.moves({ verbose: true })) {
    const is: ForcingKind[] = [];
    let why: string | undefined;
    if (m.san.includes('+') || m.san.includes('#')) is.push('check');
    if (m.captured) is.push('capture');
    if (threats && !is.length) {
      why = threatAfter(m, had, hadMate);
      if (why) is.push('threat');
    }
    const wanted = is.filter((k) => kinds.includes(k));
    const key = m.from + m.to;
    if (wanted.length && !found.has(key)) found.set(key, { from: m.from, to: m.to, san: m.san, kinds: wanted, ...(why ? { why } : {}) });
  }
  return [...found.values()];
}

function threatAfter(m: Move, had: Map<Square, number>, hadMate: boolean): string | undefined {
  const free = nullMove(m.after);
  if (!free) return undefined;
  const next = new Chess(free);
  const mate = hadMate ? undefined : mateInOne(next);
  if (mate) return `It threatens ${mate.san.replace('#', '')} with mate.`;
  let best: { sq: Square; gain: number } | null = null;
  for (const [sq, gain] of winnable(next)) {
    // A capture that was already on before the move is no new threat.
    if (gain > (had.get(sq) ?? 0) && (!best || gain > best.gain)) best = { sq, gain };
  }
  if (!best) return undefined;
  return `It threatens to win material by taking the ${NAME[next.get(best.sq)!.type]} on ${best.sq}.`;
}

/** Why a move you gave is not in the list. */
export function notForcing(fen: string, from: string, to: string, kinds: ForcingKind[]): string {
  const c = new Chess(fen);
  const m = c.moves({ verbose: true }).find((x) => x.from === from && x.to === to);
  if (!m) return 'That is not a legal move here.';
  const parts = [kinds.includes('check') && 'does not give check', kinds.includes('capture') && 'takes nothing',
    kinds.includes('threat') && 'makes no new threat to mate or to win material'].filter(Boolean) as string[];
  const list = parts.length > 1 ? `${parts.slice(0, -1).join(', ')} and ${parts.at(-1)}` : parts[0]!;
  return `${m.san} ${list}.`;
}

// ---------- Attackers and defenders ----------

export const COUNT_RULE = 'Count direct attacks only. Pinned pieces and kings count. A piece lined up behind another does not.';

export interface Fight {
  square: Square; piece: PieceSymbol; owner: Side;
  attackers: Square[]; defenders: Square[];
  /** Material the attacking side comes out ahead by if it captures, using only legal moves. */
  gain: number;
  /** Counted pieces that are pinned to their king. */
  pinned: Square[];
  /** Pieces waiting behind a counted one, not included in the counts. */
  behind: Square[];
}

const RAYS = { diag: [[1, 1], [1, -1], [-1, 1], [-1, -1]], line: [[1, 0], [-1, 0], [0, 1], [0, -1]] };

/** Whether taking this piece off the board would expose its own king. */
export function isPinned(c: Chess, sq: Square): boolean {
  const p = c.get(sq);
  if (!p || p.type === 'k') return false;
  const king = c.board().flat().find((k) => k && k.type === 'k' && k.color === p.color)!.square;
  const without = new Chess(c.fen(), { skipValidation: true });
  const before = without.attackers(king, other(p.color)).length;
  without.remove(sq);
  return without.attackers(king, other(p.color)).length > before;
}

function lineUps(c: Chess, target: Square, counted: Square[]): Square[] {
  const out: Square[] = [];
  for (const [kind, dirs] of Object.entries(RAYS)) {
    for (const d of dirs) {
      let through = false;
      for (let n = 1; ; n++) {
        const sq = offset(d, target, n);
        if (!sq) break;
        const p = c.get(sq);
        if (!p) continue;
        const slides = p.type === 'q' || p.type === (kind === 'diag' ? 'b' : 'r');
        if (counted.includes(sq)) { through = true; continue; }
        // Only a slider directly behind counted pieces of either side is waiting in line.
        if (through && slides) out.push(sq);
        break;
      }
    }
  }
  return out;
}

export function fight(fen: string, square: Square): Fight {
  const c = new Chess(fen);
  const p = c.get(square)!;
  const them = other(p.color);
  const attackers = c.attackers(square, them);
  const defenders = c.attackers(square, p.color);
  // The exchange is judged with the attacking side to move.
  const f = c.fen().split(' ');
  f[1] = them;
  f[3] = '-';
  const gain = attackers.length ? exchange(new Chess(f.join(' '), { skipValidation: true }), square) : 0;
  const all = [...attackers, ...defenders];
  return { square, piece: p.type, owner: p.color, attackers, defenders, gain, pinned: all.filter((s) => isPinned(c, s)), behind: lineUps(c, square, all) };
}

/** Squares worth asking about: a piece (not a king) that is attacked, in a position that is not check. */
export function fights(fen: string, level: number): Fight[] {
  const c = new Chess(fen);
  if (c.inCheck() || c.isGameOver()) return [];
  const out: Fight[] = [];
  for (const p of c.board().flat()) {
    if (!p || p.type === 'k' || !c.attackers(p.square, other(p.color)).length) continue;
    const f = fight(fen, p.square);
    const n = f.attackers.length + f.defenders.length;
    if (level === 1 ? n <= 3 : level === 2 ? n >= 3 : n >= 2) out.push(f);
  }
  return out;
}

// ---------- Knight routes ----------

const JUMPS = [[1, 2], [2, 1], [2, -1], [1, -2], [-1, -2], [-2, -1], [-2, 1], [-1, 2]];
export const knightJumps = (sq: Square): Square[] => JUMPS.flatMap((d) => offset(d, sq, 1) ?? []);

/** A shortest route including both ends, never landing on a blocked square; null if there is none. */
export function knightPath(from: Square, to: Square, blocked: Set<Square> = new Set()): Square[] | null {
  const came = new Map<Square, Square | null>([[from, null]]);
  const queue: Square[] = [from];
  for (let i = 0; i < queue.length; i++) {
    const at = queue[i]!;
    if (at === to) {
      const path: Square[] = [];
      for (let s: Square | null = to; s; s = came.get(s)!) path.unshift(s);
      return path;
    }
    for (const next of knightJumps(at)) {
      if (came.has(next) || blocked.has(next)) continue;
      came.set(next, at);
      queue.push(next);
    }
  }
  return null;
}

export const ALL_SQUARES: Square[] = [...'abcdefgh'].flatMap((f) => [...'12345678'].map((r) => (f + r) as Square));
export const pick = <T>(list: T[], rng: () => number = Math.random): T => list[Math.floor(rng() * list.length)]!;
export function shuffle<T>(list: T[], rng: () => number = Math.random): T[] {
  const a = [...list];
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rng() * (i + 1)); [a[i], a[j]] = [a[j]!, a[i]!]; }
  return a;
}

export interface KnightTask { from: Square; to: Square; guards: { square: Square; type: PieceSymbol }[]; blocked: Square[]; moves: number }

/** Squares a guard of Black's attacks, with only the guards on the board. */
function guarded(guards: KnightTask['guards']): Set<Square> {
  const c = new Chess('8/8/8/8/8/8/8/8 w - - 0 1', { skipValidation: true });
  for (const g of guards) c.put({ type: g.type, color: 'b' }, g.square);
  return new Set(ALL_SQUARES.filter((s) => c.attackers(s, 'b').length || guards.some((g) => g.square === s)));
}

export function knightTask(level: number, rng: () => number = Math.random): KnightTask {
  const [lo, hi] = [[1, 2], [3, 3], [3, 4], [4, 6]][level - 1]!;
  for (;;) {
    const guards: KnightTask['guards'] = [];
    if (level >= 3) {
      const squares = shuffle(ALL_SQUARES, rng).slice(0, level === 3 ? 2 : 3);
      for (const square of squares) guards.push({ square, type: pick<PieceSymbol>(['r', 'b', 'n'], rng) });
    }
    const blocked = guarded(guards);
    const free = ALL_SQUARES.filter((s) => !blocked.has(s));
    const from = pick(free, rng), to = pick(free, rng);
    const path = from === to ? null : knightPath(from, to, blocked);
    if (path && path.length - 1 >= lo! && path.length - 1 <= hi!) return { from, to, guards, blocked: [...blocked], moves: path.length - 1 };
  }
}

// ---------- Square colours ----------

const file = (s: string) => s.charCodeAt(0) - 96;
export const isLight = (s: string) => (file(s) + Number(s[1])) % 2 === 1;
export const colourName = (s: string) => (isLight(s) ? 'light' : 'dark');
export const colourWhy = (s: string) =>
  `${s[0]} is file ${file(s)} and ${file(s)} + ${s[1]} = ${file(s) + Number(s[1])}. ${isLight(s) ? 'Odd is light' : 'Even is dark'}.`;
export const sameDiagonal = (a: string, b: string) => Math.abs(file(a) - file(b)) === Math.abs(Number(a[1]) - Number(b[1]));

// ---------- Facts about a position ----------

/** Facts a player can check on the board. They describe the position; they are not the engine's reasons. */
export function facts(fen: string): string[] {
  const c = new Chess(fen);
  const pieces = c.board().flat().filter((p) => p !== null);
  const count = (s: Side, t: PieceSymbol) => pieces.filter((p) => p.color === s && p.type === t).length;
  const material = (s: Side) => pieces.reduce((n, p) => n + (p.color === s && p.type !== 'k' ? VALUE[p.type] : 0), 0);
  const out: string[] = [];
  const diff = material('w') - material('b');
  const points = `${Math.abs(diff)} ${Math.abs(diff) === 1 ? 'point' : 'points'}`;
  const extra = (s: Side) => (['q', 'r', 'b', 'n', 'p'] as const)
    .flatMap((t) => { const d = count(s, t) - count(other(s), t); return d > 0 ? [`${d} ${NAME[t]}${d > 1 ? 's' : ''}`] : []; }).join(', ');
  if (!diff) out.push(extra('w') ? `Material is level in points, but White has ${extra('w')} and Black has ${extra('b')} more.` : 'Material is level.');
  else {
    const s: Side = diff > 0 ? 'w' : 'b';
    out.push(`${SIDE_NAME[s]} is ${points} ahead in material, with ${extra(s)} more${extra(other(s)) ? ` against ${extra(other(s))}` : ''}.`);
  }
  for (const s of ['w', 'b'] as const) {
    const passed = pieces.filter((p) => p.type === 'p' && p.color === s && !pieces.some((q) => q.type === 'p' && q.color !== s
      && Math.abs(file(q.square) - file(p.square)) <= 1 && (s === 'w' ? q.square[1]! > p.square[1]! : q.square[1]! < p.square[1]!)));
    if (passed.length) out.push(`${SIDE_NAME[s]} has a passed pawn on ${passed.map((p) => p.square).join(' and ')}.`);
  }
  const home = (s: Side) => pieces.filter((p) => p.color === s && (p.type === 'n' || p.type === 'b') && p.square[1] === (s === 'w' ? '1' : '8')).length;
  if (pieces.length > 20 && home('w') !== home('b')) out.push(`Knights and bishops still at home: White ${home('w')}, Black ${home('b')}.`);
  return out;
}
