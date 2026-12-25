/**
 * What the unhinged bots say. Pure: the screen passes in the moves and what has been said, and gets
 * the next remark back. Reactions come from moves already on the board, and in a rated game nothing
 * here looks at what could happen next.
 */
import { Chess, type Move, type Square } from 'chess.js';
import type { Bot } from '#bots';
import type { Rant, Reaction, Talk, When } from '../content/unhinged';
import { captureGain, exchange, material, NAME, tryMove } from './chess';
import { heardIds, MAX_BITS, poolOf, POOLS, withId, type PoolItem, type PoolKey } from './pools';
import { toMove } from './why';
import type { GameReview, MoveClass } from './types';

type Side = 'w' | 'b';
export type Rng = () => number;
export interface Voice extends Talk { id: string; lines: Bot['lines'] }

/** One thing said. `move` marks a remark on your own graded move, which does not count towards the pace. */
export interface Entry { ply: number; key: string; say: string; move?: string }
export interface Memory {
  /** Per bot, the lines heard, the least recent first. */
  heard: Record<string, string[]>;
  /** Per bot, every rant ever heard: a short code each, run together, the least recent first. */
  rants?: Record<string, string>;
  /** For each big pool: what has been heard from it by any bot, a bit per id as base64, and where to look next. */
  pools?: Record<string, { bits?: string; at?: string }>;
  game?: { id: string; said: Entry[] };
}
const HEARD = 400;
const CODE = 6;
/** Far more rants than any one bot has. */
const RANTS = 4000;

/** A rant id as six characters. It depends only on the id, so it holds across updates. */
export function codeOf(id: string) {
  let h = 2166136261;
  for (const c of id) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
  return (h >>> 0).toString(36).padStart(CODE, '0').slice(-CODE);
}
const codes = (told: string) => told.match(/.{6}/g) ?? [];

export function hearPooled(m: Memory, pool: PoolKey, id: number) {
  const p = ((m.pools ??= {})[pool] ??= {});
  p.bits = withId(p.bits, id);
}

/** Marks a rant as heard, the most recent last. */
export function hear(m: Memory, bot: string, id: string) {
  const code = codeOf(id);
  m.rants ??= {};
  m.rants[bot] = [...codes(m.rants[bot] ?? '').filter((c) => c !== code), code].slice(-RANTS).join('');
}

export function validMemory(m: unknown): boolean {
  const obj = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v);
  const keys = (v: unknown) => Array.isArray(v) && v.length <= HEARD && v.every((k) => typeof k === 'string');
  if (!obj(m) || !obj(m.heard) || !Object.values(m.heard).every(keys)) return false;
  if (m.rants !== undefined && !(obj(m.rants) && Object.values(m.rants)
    .every((r) => typeof r === 'string' && r.length <= RANTS * CODE && r.length % CODE === 0 && /^[0-9a-z]*$/.test(r)))) return false;
  const bitmap = (b: unknown) => typeof b === 'string' && b.length <= MAX_BITS && b.length % 4 === 0 && /^[A-Za-z0-9+/]*={0,2}$/.test(b);
  if (m.pools !== undefined && !(obj(m.pools) && Object.values(m.pools)
    .every((p) => obj(p) && (p.bits === undefined || bitmap(p.bits)) && (p.at === undefined || typeof p.at === 'string')))) return false;
  const g = m.game;
  return g === undefined || (obj(g) && typeof g.id === 'string' && Array.isArray(g.said) && g.said.every((e) => obj(e)
    && typeof e.ply === 'number' && typeof e.key === 'string' && typeof e.say === 'string' && (e.move === undefined || typeof e.move === 'string')));
}

/** Adds a remark to the game's log and to what has been heard. */
export function remember(m: Memory, bot: string, game: string, e: Entry) {
  if (m.game?.id !== game) m.game = { id: game, said: [] };
  m.game.said.push(e);
  // Rants and pool pieces are remembered for good, by hear() and hearPooled(), once they have been on screen.
  if (isRant(e)) return;
  m.heard[bot] = [...(m.heard[bot] ?? []).filter((k) => k !== e.key), e.key].slice(-HEARD);
}

export const isUnhinged = (b: { group?: string } | undefined) => b?.group === 'Unhinged';
/** What an unhinged bot says with "Bots that swear" off. */
export const CLEAN: Bot['lines'] = { start: 'Good luck.', win: 'Good game. That one is mine.', lose: 'Well played.' };
export const linesOf = (bot: Bot | undefined, swear: boolean) => (bot && isUnhinged(bot) && !swear ? CLEAN : bot?.lines);

export const labelOf = (kind: Rant['kind']) => (kind === 'true' ? 'Fact' : 'Conspiracy theory');
const isRant = (e: { key: string }) => e.key.startsWith('r.') || !!poolOf(e.key);
/** The rant behind a logged line. A piece from a pool is all in the line itself, so it has nothing more. */
export function rantOf(v: Voice, e: Entry): Rant | undefined {
  const pool = poolOf(e.key);
  if (pool) return { id: e.key, kind: pool.kind, say: e.say, more: '' };
  return e.key.startsWith('r.') ? v.rants.find((r) => `r.${r.id}` === e.key) : undefined;
}
/** A Fact or a Conspiracy theory that came up on this very ply is still being read. */
export function reading(v: Voice, said: Entry[], ply: number) {
  const last = said.at(-1);
  return !!last && last.ply === ply && !!rantOf(v, last);
}
/** The line as read aloud: a rant never goes without its label. */
export function withLabel(v: Voice, e: Entry) {
  const r = rantOf(v, e);
  return r ? `${labelOf(r.kind)}. ${e.say}` : e.say;
}

interface Line { key: string; say: string }
export interface Vars { piece?: string; square?: string; san?: string }
const YOU: Record<string, string> = {
  'duct-tape-dale': 'buddy', 'aunt-brenda': 'sweetheart', 'moon-gary': 'pal', 'tower-seven': 'chief', 'cryptid-carl': 'partner',
  'professor-meltdown': 'student', 'the-intern': 'friend', 'chef-vendetta': 'chef', 'deep-state-debbie': 'citizen',
  'captain-static': 'sailor', 'the-librarian': 'reader', 'grandmaster-paranoia': 'suspect',
};

/** Fills {piece} and friends. Null when a line asks for something there is no answer to. */
export function fill(text: string, vars: Vars, bot: string): string | null {
  const known: Record<string, string | undefined> = { ...vars, you: YOU[bot] ?? 'friend' };
  let missing = false;
  const out = text.replace(/\{(\w+)\}/g, (_, k: string) => known[k] ?? (missing = true, ''));
  if (missing) return null;
  // A sentence that opens with a filled-in word still starts with a capital. A move such as e4 does not.
  return text.startsWith('{san}') ? out : out.charAt(0).toUpperCase() + out.slice(1);
}

/** The least recently heard of the lines not yet said this game. `age` is below zero for a line never heard. */
function pick<T extends Line>(pool: T[], said: Entry[], heard: string[], rng: Rng, age = (l: T) => heard.lastIndexOf(l.key)): T | null {
  const used = new Set(said.flatMap((e) => [e.key, e.say]));
  const fresh = pool.filter((l) => !used.has(l.key) && !used.has(l.say));
  if (!fresh.length) return null;
  const oldest = Math.min(...fresh.map(age));
  const ties = fresh.filter((l) => age(l) === oldest);
  return ties[Math.floor(rng() * ties.length)]!;
}

export interface Context {
  voice: Voice; said: Entry[]; heard: string[]; rng?: Rng;
  /** Codes of the rants heard, as kept in Memory. The voice holds only the kinds switched on. */
  told?: string;
  /** The loaded file of each big pool whose kind is switched on, and the bitmap of what has been heard from it. */
  pools?: { key: PoolKey; items: PoolItem[]; bits?: string }[];
}
const entry = (ply: number, l: Line | null): Entry | null => l && { ply, key: l.key, say: l.say };

/** The first hello is their own start line; later games rotate. */
export function greet({ voice, said, heard, rng = Math.random }: Context, ply: number): Entry | null {
  const all = [voice.lines.start, ...voice.hello].map((say, i) => ({ key: `h${i}`, say }));
  return entry(ply, heard.includes('h0') ? pick(all, said, heard, rng) : all[0]!);
}

export function react({ voice, said, heard, rng = Math.random }: Context, what: Reaction, ply: number, vars: Vars = {}): Entry | null {
  const pool = (voice.react[what] ?? []).flatMap((text, i) => {
    const say = fill(text, vars, voice.id);
    return say ? [{ key: `${what}.${i}`, say }] : [];
  });
  return entry(ply, pick(pool, said, heard, rng));
}

export interface Reason { what: Reaction; vars: Vars }
export interface Moment {
  ply: number;
  /** Things worth reacting to, the most important first. */
  reasons: Reason[];
  /** Lesson tags that fit the position. */
  tags: Set<When>;
  /** Captures or checks just now: rants keep out of the way. */
  hot: boolean;
}

/** Worth a word whenever they happen. The others are ordinary captures and checks, which would crowd out everything else. */
const MAJOR = new Set<string>(['youBlunder', 'youMistake', 'youGood', 'youBrilliant', 'endgame', 'early']);
const isRoutine = (e: Entry) => /^(iTake|youTake|iCheck|youCheck|youCastle|iAmWinning|iAmLosing)\./.test(e.key);

/** A piece from this pool they have not told, in their own words. The subjects they like come first. */
function poolLine({ voice, said, rng = Math.random }: Context, pool: NonNullable<Context['pools']>[number]): Line | null {
  const heard = heardIds(pool.bits);
  const used = new Set(said.map((e) => e.key));
  const fresh = pool.items.filter((f) => !heard(f.id) && !used.has(`${pool.key}.${f.id}`));
  const liked = fresh.filter((f) => voice.topics?.includes(f.topic));
  const from = liked.length ? liked : fresh;
  const item = from[Math.floor(rng() * from.length)];
  if (!item) return null;
  const wrap = (lines: string[] = []) => {
    const unused = lines.filter((l) => !said.some((e) => e.say.includes(l)));
    const some = unused.length ? unused : lines;
    return some.length ? fill(some[Math.floor(rng() * some.length)]!, {}, voice.id) ?? '' : '';
  };
  return { key: `${pool.key}.${item.id}`, say: [wrap(voice.openers), item.text, wrap(voice.closers)].filter(Boolean).join(' ') };
}
const isLesson = (e: Entry) => /^t\d/.test(e.key);

/** The next remark when it becomes your turn, or null to stay quiet. */
export function remark(c: Context, { ply, reasons, tags, hot }: Moment): Entry | null {
  const { voice, said, heard, rng = Math.random } = c;
  const paced = said.filter((e) => !e.move);
  const last = paced.at(-1);
  // Something new about every second move of theirs.
  // The first thing after hello is a fact or a theory, one move in. Only a blunder comes before it.
  const first = paced.length === 1 && !isRant(last!) && ply - last!.ply >= 2 && !reasons.some((r) => r.what === 'youBlunder');
  const due = first || !last || ply - last.ply >= 4;
  // The facts and theories are what they are for: after four moves without one it goes ahead of any quip,
  // except about a blunder, and after six it goes ahead of that too.
  const quiet = ply - (paced.filter(isRant).at(-1)?.ply ?? paced[0]?.ply ?? ply);
  const starved = first || quiet >= 12 || (quiet >= 8 && !reasons.some((r) => r.what === 'youBlunder'));
  for (const r of starved ? [] : reasons) {
    if (!MAJOR.has(r.what) && !(due && !(last && isRoutine(last)))) continue;
    const e = react(c, r.what, ply, r.vars);
    if (e) return e;
  }
  if (!due && !starved) return null;
  const lessons = voice.teach.map((t, i) => ({ key: `t${i}`, say: t.say, when: t.when })).filter((t) => t.when === 'any' || tags.has(t.when));
  const lesson = () => pick(lessons.filter((t) => t.when !== 'any'), said, heard, rng) ?? pick(lessons, said, heard, rng);
  // Facts and theories take turns, half and half whatever the size of each supply, and within a kind the
  // written rants take turns with the big pool. Whatever is switched on is all heard before any comes
  // round again: a kind with nothing unheard left is filled in by the other.
  const rant = () => {
    if (hot && !starved && paced.slice(-3).some(isRant)) return null;
    const age = new Map(codes(c.told ?? '').map((code, i) => [code, i]));
    const ageOf = (l: Line) => age.get(codeOf(l.key.slice(2))) ?? -1;
    const told = paced.filter(isRant);
    const before = told.at(-1) && rantOf(voice, told.at(-1)!)?.kind;
    const first: Rant['kind'] = before ? (before === 'true' ? 'theory' : 'true') : rng() < 0.5 ? 'true' : 'theory';
    const kinds: Rant['kind'][] = [first, first === 'true' ? 'theory' : 'true'];
    const written = (kind: Rant['kind']) => voice.rants.filter((r) => r.kind === kind).map((r) => ({ key: `r.${r.id}`, say: r.say }));
    const unheard = (kind: Rant['kind']) => {
      const own = () => pick(written(kind).filter((l) => ageOf(l) < 0), said, heard, rng, ageOf);
      const pooled = () => {
        for (const p of c.pools ?? []) {
          const line = POOLS.find((x) => x.key === p.key)!.kind === kind ? poolLine(c, p) : null;
          if (line) return line;
        }
        return null;
      };
      const wasOwn = told.filter((e) => rantOf(voice, e)?.kind === kind).at(-1)?.key.startsWith('r.');
      return wasOwn ? pooled() ?? own() : own() ?? pooled();
    };
    return unheard(kinds[0]!) ?? unheard(kinds[1]!) ?? pick([...written('true'), ...written('theory')], said, heard, rng, ageOf);
  };
  // In a quiet position, two rants to each lesson. With pieces flying, lessons lead.
  const fillers = paced.filter((e) => isLesson(e) || isRant(e));
  const lessonTurn = hot ? !fillers.length || isRant(fillers.at(-1)!) : fillers.length >= 2 && fillers.slice(-2).every(isRant);
  return entry(ply, lessonTurn && !starved ? lesson() ?? rant() : rant() ?? lesson());
}

const PIECES = { p: 1, n: 3, b: 3, r: 5, q: 9, k: 0 };

function played(startFen: string, moves: string[]) {
  const chess = new Chess(startFen);
  const out: { m: Move; net: number; check: boolean }[] = [];
  for (const uci of moves) {
    const before = new Chess(chess.fen());
    const m = tryMove(chess, uci);
    if (!m) break;
    let net = 0;
    if (m.captured) {
      net = captureGain(before, m);
      // A recapture only squares what was just lost.
      const last = out.at(-1)?.m;
      if (last?.captured && last.to === m.to) net -= PIECES[last.captured];
    }
    out.push({ m, net, check: chess.inCheck() });
  }
  return { chess, out };
}

export const varsOf = (m: Move, piece: Move['piece'] = m.piece): Vars => ({ piece: NAME[piece], square: m.to, san: m.san });

/**
 * What your last move and their answer give them to talk about. With move feedback on, your
 * mistakes and good moves are left to the grade, so they are not judged twice.
 */
export function reasons(startFen: string, moves: string[], me: Side, said: Entry[], feedback: boolean): Reason[] {
  const { chess, out } = played(startFen, moves);
  const last = out.at(-1);
  if (!last || last.m.color === me) return [];
  const mine = out.at(-2);
  const list: Reason[] = [];
  const add = (what: Reaction, vars: Vars = {}) => list.push({ what, vars });
  if (last.m.captured && last.net >= 2 && !feedback) add(last.net >= 3 ? 'youBlunder' : 'youMistake', varsOf(last.m, last.m.captured));
  if (last.check) add('iCheck', varsOf(last.m));
  if (mine?.check) add('youCheck', varsOf(mine.m));
  if (mine?.m.captured && mine.net >= 2 && !feedback) add('youGood', varsOf(mine.m));
  if (mine?.m.san.startsWith('O-O')) add('youCastle', varsOf(mine.m, 'k'));
  if (last.m.captured) add('iTake', varsOf(last.m, last.m.captured));
  if (mine?.m.captured) add('youTake', varsOf(mine.m, mine.m.captured));
  // The rest are passing remarks: once in a while, not every move.
  const recent = new Set(said.slice(-6).map((e) => e.key.split('.')[0]));
  const lead = material(chess, me === 'w' ? 'b' : 'w');
  if (lead >= 4 && !recent.has('iAmWinning')) add('iAmWinning');
  if (lead <= -4 && !recent.has('iAmLosing')) add('iAmLosing');
  const once = (what: Reaction) => { if (!said.some((e) => e.key.startsWith(`${what}.`))) add(what); };
  if (heavy(chess) <= ENDGAME) once('endgame');
  if (moves.length >= 4 && moves.length <= 9) once('early');
  return list;
}

/** Their reaction to your graded move, if it calls for one. */
export function gradeReaction(c: Context, cls: MoveClass, startFen: string, moves: string[], ply: number): Entry | null {
  const what = ({
    blunder: 'youBlunder', miss: 'youBlunder', mistake: 'youMistake', inaccuracy: 'youMistake',
    brilliant: 'youBrilliant', great: 'youBrilliant', best: 'youGood', excellent: 'youGood',
  } as Partial<Record<MoveClass, Reaction>>)[cls];
  const m = played(startFen, moves.slice(0, ply + 1)).out[ply]?.m;
  if (!what || !m) return null;
  // Praise for ordinary good moves is rationed, or it soon runs dry.
  if (what === 'youGood' && c.said.some((e) => e.key.startsWith('youGood.') && ply + 1 - e.ply < 8)) return null;
  const e = react(c, what, ply + 1, varsOf(m));
  return e && { ...e, move: moves[ply]! };
}

const ENDGAME = 16;
/** Material on the board apart from pawns and kings, both sides together. */
const heavy = (c: Chess) => c.board().flat().reduce((s, p) => s + (p && p.type !== 'p' ? PIECES[p.type] : 0), 0);

export const hot = (startFen: string, moves: string[]) => played(startFen, moves).out.slice(-4).some((x) => !!x.m.captured || x.check);

/**
 * The lesson tags that fit, with you to move. In a rated game only what anyone can see at a glance
 * counts (stage, material, the clock): nothing about pieces in danger or chances on the board.
 */
export function situation(fen: string, me: Side, { rated = false, lowTime = false } = {}): Set<When> {
  const c = new Chess(fen);
  const them = me === 'w' ? 'b' : 'w';
  const move = Number(fen.split(' ')[5]);
  const tags = new Set<When>(['any']);
  const men = c.board().flat().filter((p) => p !== null);
  const mine = men.filter((p) => p.color === me);
  const home = me === 'w' ? '1' : '8';
  const endgame = heavy(c) <= ENDGAME;
  const king = mine.find((p) => p.type === 'k')!.square;
  if (endgame) tags.add('endgame').add('king').add('pawns');
  else if (move <= 8) {
    tags.add('opening').add('centre');
    if (mine.some((p) => (p.type === 'n' || p.type === 'b') && p.square[1] === home)) tags.add('development');
  } else tags.add('pawns');
  const rights = c.getCastlingRights(me);
  if (!endgame && king === `e${home}` && (rights.k || rights.q) && move >= 4) tags.add('castle');
  if (move > 8 || endgame) {
    for (const [type, tag] of [['r', 'rook'], ['n', 'knight'], ['b', 'bishop'], ['q', 'queen']] as const)
      if (mine.some((p) => p.type === type)) tags.add(tag);
  } else if (mine.some((p) => p.type === 'q' && p.square !== `d${home}`)) tags.add('queen');
  const lead = material(c, me);
  if (lead >= 3) tags.add('winning').add('trade');
  if (lead <= -3) tags.add('losing');
  if (c.inCheck()) tags.add('check');
  if (lowTime) tags.add('time');
  if (rated) return tags;
  // Only unrated games: these say something about the position in front of you.
  const attacked = toMove(c, them);
  const inDanger = mine.some((p) => p.type !== 'k' && exchange(attacked, p.square as Square) > 0);
  const free = men.some((p) => p.color === them && p.type !== 'k' && exchange(c, p.square as Square) > 0);
  if (inDanger) tags.add('hanging').add('defence');
  if (free) tags.add('hanging').add('tactics');
  const theirKing = men.find((p) => p.color === them && p.type === 'k')!.square;
  if (!endgame && move > 8 && 'def'.includes(theirKing[0]!)) tags.add('attack');
  return tags;
}

export interface Fix { move: string; opener: string; text: string }

/** Up to three of your worst moves from the review, in the order played, each opened in their voice. */
export function fixes(c: Context, review: GameReview, startFen: string, side: Side): Fix[] {
  const { out } = played(startFen, review.moves.map((m) => m.uci));
  const bad = review.moves.map((m, i) => ({ m, i }))
    .filter(({ m, i }) => out[i]?.m.color === side && (m.cls === 'blunder' || m.cls === 'mistake' || m.cls === 'miss') && m.note)
    .sort((a, b) => b.m.drop - a.m.drop).slice(0, 3).sort((a, b) => a.i - b.i);
  const used = [...c.said];
  return bad.map(({ m, i }) => {
    const x = out[i]!.m;
    const open = react({ ...c, said: used }, m.cls === 'mistake' ? 'youMistake' : 'youBlunder', i, varsOf(x));
    if (open) used.push(open);
    return { move: `Move ${x.before.split(' ')[5]}, ${x.san}`, opener: open?.say ?? '', text: m.note };
  });
}
