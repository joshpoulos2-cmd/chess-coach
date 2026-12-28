// The bite engine: turns a unit (or later any lesson) into a short queue of one-screen questions.
import bites from '#bites';
import type { Opening } from '#openings';
import type { OpeningBites } from '#bites';
import { Chess } from 'chess.js';
import { posKey, tryMove, uciOf } from './chess';
import { linesOf, ownMoves, sideOf, unitsOf, type Unit } from './path';
import type { LineMove } from './pgn';

/** A move to be played from a position, with the move that led there so it can be shown. */
export interface Ask { fen: string; prev: { fen: string; uci: string } | null; uci: string; san: string; why: string; accept: string[] }

/** One of your moves in a line, and the reply the app then plays. */
export interface LineStep { fen: string; uci: string; san: string; why: string; reply: { uci: string; san: string; say?: string } | null }

/** `side` is where the board is seen from, when that is not the side to move. */
export type Bite = { id: string; side?: 'w' | 'b' } & (
  | ({ k: 'watch' } & Ask)
  | ({ k: 'move'; /** Set by the tracks: the question, a hint, and unlisted moves go to the engine. */ ask?: string; hint?: string; judge?: boolean;
    /** The right answer of the quiz question this move was made from, so that it is known as the same one. */ quiz?: string } & Ask)
  | { k: 'note'; fen: string; ask: string; answer: string; why: string }
  | { k: 'show'; fen: string; text: string; arrows: string[]; marks: string[] }
  | { k: 'line'; fen: string; ask: string; moves: LineStep[] }
  | { k: 'play'; fen: string; ask: string; goal: 'win' | 'draw'; maxMoves: number }
  | { k: 'two'; first: Ask; second: Ask }
  | { k: 'choice'; fen: string; ask: string; options: string[]; answer: number; why: string }
  | { k: 'tap'; fen: string; ask: string; squares: string[]; why: string; /** Choosing between the two sides is the question. */ sides?: boolean }
  | { k: 'setup'; fen: string; pieces: { piece: string; to: string }[]; why: string }
  | { k: 'punish'; fen: string; before: { fen: string; uci: string } | null; ask: string; best: string[]; hint: string; why: string }
  | { k: 'speed'; items: Ask[]; seconds: number }
);

/** A tap question with several right squares wants every one of them, unless it says "Tap a ..." or "Tap one ...". */
export const wantsAll = (b: { ask: string; squares: string[] }) => b.squares.length > 1 && !/\btap (a|an|any|one)\b/i.test(b.ask);
export const graded = (b: Bite) => b.k !== 'watch' && b.k !== 'show' && b.k !== 'note';

/** With quizzes off a written question is read, not asked. */
export const toNote = (b: Extract<Bite, { k: 'choice' }>): Bite =>
  ({ id: b.id, side: b.side, k: 'note', fen: b.fen, ask: b.ask, answer: b.options[b.answer]!, why: b.why });
export const MAX_BITES = 12;
export const MIN_BITES = 8;

const known = new WeakMap<Opening, Map<string, string[]>>();
/** Every move some line of the opening plays from each position. */
function played(o: Opening) {
  let found = known.get(o);
  if (!found) {
    known.set(o, found = new Map());
    for (const m of linesOf(o).flat()) {
      const key = posKey(m.before);
      const list = found.get(key) ?? [];
      if (!list.includes(m.uci)) found.set(key, [...list, m.uci]);
    }
  }
  return found;
}

export const asks = (o: Opening, u: Unit): Ask[] => ownMoves(o, u).map((m) => {
  const i = u.moves.indexOf(m);
  const prev = u.moves[i - 1];
  // Any move some line of the opening plays here is right.
  const accept = played(o).get(posKey(m.before)) ?? [m.uci];
  return { fen: m.before, prev: prev ? { fen: prev.before, uci: prev.uci } : null, uci: m.uci, san: m.san, why: m.comment || defaultWhy(m), accept };
});

/** What is said of a move when the line has no note: true, but no reason. */
export function defaultWhy(m: Pick<LineMove, 'san'>) {
  if (m.san.startsWith('O-O')) return 'The king gets safe and the rook joins in.';
  if (m.san.includes('x')) return `${m.san} takes back or wins something.`;
  if (/^[NB]/.test(m.san)) return `${m.san} brings a piece into the game.`;
  if (/^[a-h]/.test(m.san)) return `${m.san} claims space and opens lines.`;
  return `${m.san} is the move of this line.`;
}

const legal = (fen: string, uci: string) => { try { return !!tryMove(new Chess(fen), uci); } catch { return false; } };

/** The move that turns one position into another. */
function moveBetween(before: string, after: string): string | null {
  try {
    const chess = new Chess(before);
    const found = chess.moves({ verbose: true }).find((m) => posKey(m.after) === posKey(after));
    return found ? uciOf(found) : null;
  } catch { return null; }
}

type Punish = NonNullable<OpeningBites['punish']>[number];
const looked = new WeakMap<Punish, { best: string[]; uci: string | null }>();
/** The legal answers to a mistake and the move that was the mistake, worked out once. */
function lookedAt(p: Punish) {
  let found = looked.get(p);
  if (!found) looked.set(p, found = { best: p.best.filter((u) => legal(p.fen, u)), uci: p.before ? moveBetween(p.before, p.fen) : null });
  return found;
}

type Written = Extract<Bite, { k: 'choice' | 'tap' | 'punish' }>;

/**
 * Shares the written questions out among the units: each goes with the unit whose moves pass
 * through its position, and ones off every line are spread over the units from the end.
 */
export function written(units: Unit[], data: OpeningBites | undefined): Written[][] {
  const out: Written[][] = units.map(() => []);
  const keys = units.map((u) => new Set(u.moves.slice(u.from - 1, u.to).flatMap((m) => [posKey(m.before), posKey(m.after)])));
  let spare = units.length - 1;
  const place = (at: string, bite: Written) => {
    let n = keys.findIndex((k) => k.has(posKey(at)));
    if (n < 0) { n = spare; spare = spare > 0 ? spare - 1 : units.length - 1; }
    out[n]?.push(bite);
  };
  data?.quizzes?.forEach((q, i) => {
    if (q.options.length > 1 && q.options[q.answer] !== undefined)
      place(q.fen, { id: `quiz${i}`, k: 'choice', fen: q.fen, ask: q.ask, options: q.options, answer: q.answer, why: q.why });
  });
  data?.targets?.forEach((t, i) => {
    if (t.squares.length) place(t.fen, { id: `target${i}`, k: 'tap', fen: t.fen, ask: t.ask, squares: t.squares, why: t.why });
  });
  data?.punish?.forEach((p, i) => {
    const { best, uci } = lookedAt(p);
    if (best.length) place(p.before ?? p.fen, {
      id: `punish${i}`, k: 'punish', fen: p.fen, before: uci ? { fen: p.before!, uci } : null, ask: p.ask, best,
      hint: p.hint ?? 'Look for checks, captures and threats.', why: p.why,
    });
  });
  return out;
}

/** "Which is the reason for this move?" made from the line's own notes, when nothing was written. */
function reason(o: Opening, ask: Ask, rng: () => number): Bite | null {
  const others = [...new Set(linesOf(o).flat().filter((m) => m.comment && m.before.split(' ')[1] === sideOf(o) && m.comment !== ask.why && !m.comment.includes(ask.san))
    .map((m) => m.comment))];
  if (others.length < 2) return null;
  const pick = () => others.splice(Math.floor(rng() * others.length), 1)[0]!;
  const options = [pick(), pick()];
  const answer = Math.floor(rng() * 3);
  options.splice(answer, 0, ask.why);
  return { id: `why:${ask.san}`, k: 'choice', fen: ask.fen, ask: `Why is ${ask.san} played here?`, options, answer, why: ask.why };
}

export interface BuildOptions {
  /** learn shows each new move first; practise asks from memory; check is the short test-out. */
  mode: 'learn' | 'practise' | 'check';
  rng?: () => number;
  data?: OpeningBites;
  /** Multiple-choice questions and the speed round. Off unless switched on in Settings. */
  quizzes?: boolean;
}

/** The queue for one unit. Ids are numbered, since the same position may be asked twice. */
export const buildUnit = (o: Opening, n: number, options: BuildOptions): Bite[] =>
  queueFor(o, n, options).map((b, i) => ({ ...b, id: `${i}:${b.id}` }));

function queueFor(o: Opening, n: number, { mode, rng = Math.random, data = bites[o.id], quizzes }: BuildOptions): Bite[] {
  const units = unitsOf(o, data);
  const unit = units[n];
  if (!unit) return [];
  const pick = <T,>(list: T[], count: number) => {
    const pool = [...list];
    return Array.from({ length: Math.min(count, pool.length) }, () => pool.splice(Math.floor(rng() * pool.length), 1)[0]!);
  };
  const here = asks(o, unit);
  const older = units.slice(0, n).flatMap((u) => asks(o, u)).filter((a) => !here.some((h) => h.fen === a.fen));
  const extra = written(units, data);
  const move = (a: Ask, tag: string): Bite => ({ id: `${tag}:${a.fen}`, k: 'move', ...a });
  const speed = (items: Ask[]): Bite => ({ id: 'speed', k: 'speed', items, seconds: 6 });

  if (mode === 'check') {
    // Six bites from everything up to and including this unit.
    const all = [...older, ...here];
    const questions = pick(extra.slice(0, n + 1).flat().filter((q) => quizzes || q.k !== 'choice'), 2);
    const moves = pick(all, 6 - questions.length).sort((a, b) => all.indexOf(a) - all.indexOf(b)).map((a) => move(a, 'check'));
    return [...moves, ...questions];
  }

  // Up to four new moves a unit, so there is one idea at a time.
  const fresh = here.filter((a) => !older.some((b) => b.uci === a.uci && posKey(b.fen) === posKey(a.fen)));
  const focus = (fresh.length ? fresh : here).slice(0, 4);
  const out: Bite[] = [];
  if (mode === 'learn') {
    for (const [i, a] of focus.entries()) {
      out.push({ id: `watch:${a.fen}`, k: 'watch', ...a });
      // Recall the one before as soon as the next has been shown.
      if (i > 0) out.push(move(focus[i - 1]!, 'recall'));
    }
    out.push(move(focus.at(-1)!, 'recall'));
  } else {
    out.push(...here.map((a) => move(a, 'recall')));
  }
  const own = extra[n] ?? [];
  // With quizzes off, one written question at most is read as a note, and none is made up.
  const questions: Bite[] = pick(quizzes ? own : own.filter((q) => q.k !== 'choice'), 3);
  if (!quizzes && mode === 'learn') questions.push(...pick(own.filter((q) => q.k === 'choice'), 1).map((q) => toNote(q as Extract<Bite, { k: 'choice' }>)));
  if (quizzes && !questions.some((q) => q.k === 'choice')) {
    const made = reason(o, focus.find((a) => a.why !== defaultWhy(a)) ?? focus[0]!, rng);
    if (made) questions.push(made);
  }
  if (n === 0 && data?.setup?.pieces.length)
    questions.push({ id: 'setup', k: 'setup', fen: data.setup.fen, pieces: data.setup.pieces, why: data.setup.why });
  out.push(...questions);
  out.push(...pick(older, 1).map((a) => move(a, 'mix')));
  if (here.length > 1) {
    const i = Math.floor(rng() * (here.length - 1));
    out.push({ id: 'two', k: 'two', first: here[i]!, second: here[i + 1]! });
  }
  // Short units are filled with more of what came before.
  const more = [...pick(older, MIN_BITES), ...here];
  for (let i = 0; out.length < MIN_BITES - 1 && i < more.length; i++) out.push(move(more[i]!, `again${i}`));
  if (!quizzes) return out.slice(0, MAX_BITES);
  const known = [...pick(here, 3), ...pick(older, 1)];
  return [...out.slice(0, MAX_BITES - 1), speed(known)];
}

