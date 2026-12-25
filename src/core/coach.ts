/**
 * What the coach says. Every sentence is built from a fact checked on the board (or, for mate and
 * material, on the engine's own line). When nothing is certain it says nothing.
 */
import { Chess, type Move, type PieceSymbol, type Square } from 'chess.js';
import { nearestLevel } from './bot';
import { captureGain, exchange, NAME, posKey, pvGain, tryMove, uciOf, VALUE } from './chess';
import { findClue, lookFor } from './clue';
import { isSlip, phaseOf, winDrop, winPercent } from './classify';
import type { Analysis } from './engine';
import { nullMove, type Threat } from './live';
import { facts, forced, passed, points, stopsMate, toMove, type Fact } from './why';
import type { Evaluation, MoveClass } from './types';

export type Talk = 'every' | 'key' | 'mistakes';
export const TALK: [Talk, string][] = [['every', 'Every move'], ['key', 'Key moments'], ['mistakes', 'Only mistakes']];

export interface Draw { from: string; to?: string; color: 'red' | 'green' | 'blue' | 'yellow' }
export type NoteKind = 'check' | 'threat' | 'tactic' | 'theirs' | 'loose' | 'opening' | 'plan';
export interface Note { kind: NoteKind; /** The same key is the same thing to say. */ key: string; text: string; draw?: Draw }

type Color = 'w' | 'b';
const other = (c: Color): Color => (c === 'w' ? 'b' : 'w');
const men = (c: Chess, color: Color) => c.board().flat().flatMap((p) => (p && p.color === color ? [p] : []));
const list = (items: string[]) => (items.length < 3 ? items.join(' and ') : `${items.slice(0, -1).join(', ')} and ${items.at(-1)}`);
const lower = (s: string) => (/^(White|Black)\b/.test(s) ? s : s[0]!.toLowerCase() + s.slice(1));

/** A move by the threat's squares, taking a queen if it is a pawn reaching the end. */
function moveOn(c: Chess, from: string, to: string): Move | null {
  return tryMove(new Chess(c.fen(), { skipValidation: true }), from + to) ?? tryMove(new Chess(c.fen(), { skipValidation: true }), `${from}${to}q`);
}

/** "forks the king on e1 and the rook on a1" said to the owner of those pieces. */
const yours = (text: string) => text.replace(/\bthe (pawn|knight|bishop|rook|queen|king)\b/g, 'your $1')
  .replace(/the undefended (pawn|knight|bishop|rook|queen)/g, 'your undefended $1');

/** Said about the other side's pieces. */
const theirs = (text: string) => text.replace(/\bthe (pawn|knight|bishop|rook|queen|king)\b/g, 'their $1')
  .replace(/the undefended (pawn|knight|bishop|rook|queen)/g, 'their undefended $1');

export interface LastMove { fen: string; uci: string }

export interface Position {
  fen: string;
  /** Two or more lines from the position. */
  now: Analysis | null;
  threat: Threat | null;
  /** The opponent's move that led here. */
  last?: LastMove | null;
  book?: BookIdea | null;
  talk: Talk;
  /** Keys already said this game, with the ply each was last said. */
  said: ReadonlyMap<string, number>;
  ply: number;
}

export interface BookIdea { name: string; comment: string }

const checkNote = (c: Chess): Note | null => {
  if (!c.inCheck()) return null;
  const me = c.turn();
  const king = men(c, me).find((p) => p.type === 'k')!;
  const by = c.attackers(king.square, other(me));
  if (!by.length) return null;
  const who = list(by.map((sq) => `the ${NAME[c.get(sq)!.type]} on ${sq}`));
  return { kind: 'check', key: `check ${by.join()} ${king.square}`, text: `You are in check from ${who}.`, draw: { from: by[0]!, to: king.square, color: 'red' } };
};

/** What the other side would do with a free move, if it really is something. */
export function threatNote(fen: string, t: Threat | null): Note | null {
  const flipped = t && nullMove(fen);
  if (!t || !flipped) return null;
  const c = new Chess(flipped);
  const m = moveOn(c, t.from, t.to);
  if (!m) return null;
  const draw: Draw = { from: t.from, to: t.to, color: 'red' };
  const note = (text: string): Note => ({ kind: 'threat', key: `threat ${m.to} ${m.captured ?? m.piece}`, text, draw });
  if (m.san.endsWith('#')) return note(`Careful: they are threatening ${m.san.replace('#', '')}, which would be mate.`);
  if (t.mate) return null;
  if (m.captured) {
    if (captureGain(c, m) < 1) return null;
    const mine = new Chess(fen);
    if (mine.get(m.to)?.type !== m.captured) return null;
    const free = !mine.attackers(m.to, mine.turn()).length;
    return note(free
      ? `Your ${NAME[m.captured]} on ${m.to} is undefended, and their ${NAME[m.piece]} on ${m.from} is attacking it.`
      : `Their ${NAME[m.piece]} on ${m.from} is threatening to win your ${NAME[m.captured]} on ${m.to}.`);
  }
  // A quiet threat counts only if it forks, and the forking piece cannot simply be taken.
  const fork = facts(c, m).find((f) => f.kind === 'fork');
  if (!fork || exchange(new Chess(m.after), m.to) > 0) return null;
  return note(`Careful: ${m.san} would ${yours(fork.text).replace('forks', 'fork')}.`);
}

const isRecapture = (m: Move, last?: LastMove | null) => !!last && last.uci.slice(2, 4) === m.to && !!new Chess(last.fen).get(m.to as Square);

/** The engine's first move, when it is a forcing one that wins something. Never named. */
export function tacticNote(fen: string, now: Analysis | null, last?: LastMove | null): Note | null {
  const pv = now?.lines[0]?.pv;
  if (!now || !pv?.[0]) return null;
  const c = new Chess(fen);
  const me = c.turn();
  const sign = me === 'w' ? 1 : -1;
  const m = tryMove(new Chess(fen), pv[0]);
  if (!m) return null;
  const check = /[+#]$/.test(m.san);
  if (now.mate !== null && now.mate * sign > 0) {
    const n = now.mate * sign;
    if (n > 3 || !check) return null;
    return { kind: 'tactic', key: 'mate', text: n === 1 ? 'You can give mate right now. Look at every check.' : 'There is a forced mate for you. Look at every check.' };
  }
  if (!check && !m.captured) return null;
  if (c.inCheck()) return null;
  // Taking back is not something to puzzle over.
  if (isRecapture(m, last) && captureGain(c, m) <= 0) return null;
  if (pvGain(fen, pv) < 2) return null;
  if (m.captured && !check && captureGain(c, m) < 1) return null;
  const second = now.lines.find((l) => l.pv[0] !== pv[0]);
  if (!second || winPercent(now.lines[0]!.cp * sign) - winPercent(second.cp * sign) < 8) return null;
  return { kind: 'tactic', key: `tactic ${posKey(fen)}`, text: 'You can win something here. Look for a check or a capture.' };
}

/** What their last move did: the one line about the opponent. */
export function theirMoveNote(fen: string, last?: LastMove | null): Note | null {
  if (!last) return null;
  const before = new Chess(last.fen);
  const m = tryMove(new Chess(last.fen), last.uci);
  if (!m || posKey(m.after) !== posKey(fen)) return null;
  const note = (text: string, draw?: Draw): Note => ({ kind: 'theirs', key: `theirs ${m.san}`, text, ...(draw ? { draw } : {}) });
  const found = facts(before, m);
  const now = new Chess(fen);
  if (m.promotion) return note(`Their pawn has become a ${NAME[m.promotion]} on ${m.to}.`);
  const fork = found.find((f) => f.kind === 'fork' || f.kind === 'pin' || f.kind === 'skewer');
  // A forking or pinning piece that can simply be taken is not the story.
  if (fork && exchange(now, m.to) <= 0) return note(`Their ${m.san} ${yours(fork.text)}.`);
  if (m.captured) {
    const back = now.moves({ verbose: true }).some((r) => r.to === m.to);
    return note(`${m.san} took your ${NAME[m.captured]}${back ? ', and you can take back' : ''}.`);
  }
  const attack = found.find((f) => f.kind === 'attack');
  if (attack) {
    const sq = attack.at[0]!;
    const piece = now.get(sq)!;
    return note(`Their ${NAME[m.piece]} moved to ${m.to} and now attacks your ${NAME[piece.type]} on ${sq}.`, { from: m.to, to: sq, color: 'red' });
  }
  if (m.flags.includes('k') || m.flags.includes('q')) return note('They have castled, so their king has left the centre.');
  return null;
}

const HOME: Partial<Record<PieceSymbol, string[]>> = { n: ['b1', 'g1'], b: ['c1', 'f1'], r: ['a1', 'h1'], q: ['d1'] };
const atHome = (type: PieceSymbol, sq: string, me: Color) => !!HOME[type]?.includes(me === 'w' ? sq : `${sq[0]}${9 - Number(sq[1])}`);
const rank = (sq: string, me: Color) => (me === 'w' ? Number(sq[1]) : 9 - Number(sq[1]));

/** A piece of yours with nothing defending it, away from home. One already attacked is the threat's business. */
export function looseNote(fen: string, said?: ReadonlyMap<string, number>): Note | null {
  const c = new Chess(fen);
  const me = c.turn();
  const found = men(c, me)
    .filter((p) => p.type !== 'p' && p.type !== 'k' && p.type !== 'q' && !atHome(p.type, p.square, me) && !c.attackers(p.square, me).length && !c.attackers(p.square, other(me)).length
      && !said?.has(`loose ${p.type} ${p.square}`))
    .sort((a, b) => VALUE[b.type] - VALUE[a.type])[0];
  if (!found || phaseOf(fen) === 'endgame' || Number(fen.split(' ')[5]) < 6) return null;
  return {
    kind: 'loose', key: `loose ${found.type} ${found.square}`,
    text: `Nothing defends your ${NAME[found.type]} on ${found.square}, so keep an eye on it.`, draw: { from: found.square, color: 'yellow' },
  };
}

/** A safe legal move of one of your pieces to a square passing the test. */
function safeMove(c: Chess, from: Square, to: (sq: Square) => boolean): Move | null {
  return c.moves({ square: from, verbose: true }).find((m) => to(m.to) && exchange(new Chess(m.after), m.to) <= (m.captured ? VALUE[m.captured] : 0)) ?? null;
}

const fileOf = (c: Chess, file: string) => Array.from({ length: 8 }, (_, i) => c.get(`${file}${i + 1}` as Square)).filter((p) => p?.type === 'p');

/** Plans from the position, most pressing first. */
export function planNotes(fen: string): Note[] {
  const c = new Chess(fen);
  if (c.inCheck() || c.isGameOver()) return [];
  const me = c.turn();
  const full = Number(fen.split(' ')[5]);
  const out: Note[] = [];
  const add = (key: string, text: string, draw?: Draw) => out.push({ kind: 'plan', key, text, ...(draw ? { draw } : {}) });
  const king = men(c, me).find((p) => p.type === 'k')!;
  const home = me === 'w' ? 'e1' : 'e8';
  const rights = c.getCastlingRights(me);
  const castle = c.moves({ verbose: true }).find((m) => m.flags.includes('k') || m.flags.includes('q'));
  const queenOff = !men(c, other(me)).some((p) => p.type === 'q');
  const phase = phaseOf(fen);
  if (phase !== 'endgame') {
    if (castle && full >= 4) add('castle', 'You can castle now and get your king out of the centre.', { from: castle.from, to: castle.to, color: 'blue' });
    else if (king.square === home && (rights.k || rights.q) && full >= 7)
      add('king', 'Your king is still in the centre, so clear the way to castle.', { from: home, color: 'yellow' });
    if (full >= 3 && full <= 20) {
      for (const p of men(c, me)) {
        if ((p.type !== 'n' && p.type !== 'b') || !atHome(p.type, p.square, me) || !safeMove(c, p.square, () => true)) continue;
        add(`develop ${p.square}`, `Your ${NAME[p.type]} on ${p.square} has not moved yet. Bring it into the game.`, { from: p.square, color: 'blue' });
      }
    }
  }
  const files = 'abcdefgh'.split('');
  for (const p of men(c, me)) {
    if (p.type !== 'r' || !fileOf(c, p.square[0]!).length) continue;
    const move = safeMove(c, p.square, (sq) => !fileOf(c, sq[0]!).length);
    if (!move || !files.includes(move.to[0]!)) continue;
    add(`file ${move.to[0]}`, `The ${move.to[0]}-file has no pawns on it, and your rook on ${p.square} can use it.`, { from: p.square, to: move.to, color: 'blue' });
    break;
  }
  for (const p of men(c, me)) {
    if (p.type !== 'p' || rank(p.square, me) < (phase === 'endgame' ? 3 : 4)) continue;
    if (!passed(c, p.square, me)) continue;
    add(`passed ${p.square}`, `Your pawn on ${p.square} is passed: no enemy pawn can stop it on the way.`, { from: p.square, color: 'green' });
    break;
  }
  if (phase === 'endgame' && queenOff && !men(c, me).some((p) => p.type === 'q') && rank(king.square, me) === 1)
    add('active king', 'The queens are gone, so your king can safely step forward and help.', { from: king.square, color: 'blue' });
  return out;
}

const openingNote = (b?: BookIdea | null): Note | null =>
  (b?.comment ? {
    kind: 'opening', key: `opening ${b.name} ${b.comment}`,
    // "Against 1.c4" names what you are answering, which reads oddly as a heading.
    text: `${b.name.startsWith('Against') ? 'Next' : `${b.name}, next`} step: ${lower(b.comment)}`,
  } : null);

/** How many plies before the same urgent thing is worth repeating. */
const REPEAT = 4;

/** The one thing worth saying before your move, or nothing. */
export function beforeMove(x: Position): Note | null {
  if (x.talk === 'mistakes') return null;
  const recent = (n: Note | null) => (n && !(x.said.has(n.key) && x.ply - x.said.get(n.key)! > 0 && x.ply - x.said.get(n.key)! <= REPEAT) ? n : null);
  const once = (n: Note | null) => (n && !(x.said.has(n.key) && x.said.get(n.key) !== x.ply) ? n : null);
  const c = new Chess(x.fen);
  if (c.isGameOver()) return null;
  const theirs = () => once(theirMoveNote(x.fen, x.last));
  const urgent = recent(checkNote(c)) ?? recent(threatNote(x.fen, x.threat)) ?? recent(tacticNote(x.fen, x.now, x.last));
  if (urgent) return urgent;
  const opp = theirs();
  if (opp) return opp;
  const quietFor = (prefix: string, plies: number) => x.talk === 'key'
    && [...x.said].some(([k, at]) => k.startsWith(prefix) && at !== x.ply && x.ply - at < plies);
  const loose = looseNote(x.fen, x.talk === 'every' ? undefined : x.said);
  const lately = [...x.said].some(([k, at]) => k.startsWith('loose ') && at !== x.ply && x.ply - at < 8);
  if (once(loose) && !lately && !quietFor('loose ', 12)) return loose;
  const book = once(openingNote(x.book));
  if (book) return book;
  // In key moments, plans are spaced out.
  if (quietFor('plan:', 6)) return null;
  return planNotes(x.fen).find((n) => once({ ...n, key: `plan:${n.key}` })) ?? null;
}

/** The key under which a note is remembered. */
export const saidKey = (n: Note) => (n.kind === 'plan' ? `plan:${n.key}` : n.key);

/* After your move. */

export type Lesson = 'hung' | 'allowedMate' | 'missedMate' | 'fork' | 'pin' | 'capture' | 'opening' | 'endgame' | 'other';
export interface Mistake { text: string; cause: Lesson; reply?: Draw }

export interface Moved { fen: string; uci: string; before: Analysis; after: Analysis | (Evaluation & { lines: Analysis['lines']; best: string }) }

/** Who stands how, from the mover's side: 0 losing, 1 worse, 2 level, 3 better, 4 winning. */
const standing = (win: number) => (win >= 75 ? 4 : win >= 58 ? 3 : win > 42 ? 2 : win > 25 ? 1 : 0);
const VERDICT = ['they are now winning', 'they are now clearly better', 'your advantage is gone', 'you are no longer winning'];

/** The same words said by the other player. */
export const swapSides = (text: string) => text.replace(/\b(your|their)\b/g, (w) => (w === 'your' ? 'their' : 'your'));

/** Why a slip is a slip. Never names the better move, so that you can find it yourself. */
function slip(x: Moved & { named?: boolean }): Mistake {
  const chess = new Chess(x.fen);
  const me = chess.turn();
  const sign = me === 'w' ? 1 : -1;
  const played = tryMove(chess, x.uci)!;
  const san = played.san;
  const reply = x.after.best && x.after.best !== '(none)' ? tryMove(new Chess(played.after), x.after.best) : null;
  const arrow: Draw | undefined = reply ? { from: reply.from, to: reply.to, color: 'red' } : undefined;
  const said = (cause: Lesson, text: string, withReply = true): Mistake => ({ cause, text, ...(withReply && arrow ? { reply: arrow } : {}) });
  const mate = (e: Evaluation) => (e.mate === null ? 0 : e.mate * sign);
  const phase: Lesson = phaseOf(x.fen) === 'endgame' ? 'endgame' : phaseOf(x.fen) === 'opening' ? 'opening' : 'other';

  if (chess.isStalemate()) return said('other', `${san} is stalemate, so the game would only be drawn.`, false);
  if (mate(x.after) < 0 && mate(x.before) >= 0 && reply) {
    const n = Math.abs(mate(x.after));
    return said('allowedMate', n === 1 ? `${san} allows ${reply.san.replace('#', '')}, which is mate.`
      : `${san} lets them force mate in ${n}, starting with ${reply.san}.`);
  }
  const pv = x.after.lines[0]?.pv ?? (x.after.best ? [x.after.best] : []);
  const taken = played.captured ? VALUE[played.captured] : 0;
  const loses = () => pvGain(played.after, pv) - taken >= 1;
  if (reply?.captured && captureGain(new Chess(played.after), reply) - taken >= 1 && loses()) {
    const moved = reply.to === played.to;
    const free = !new Chess(reply.after).moves({ verbose: true }).some((r) => r.to === reply.to);
    const what = `${NAME[reply.captured]} on ${reply.to}`;
    // A capture just made is not nothing: say what was won for it.
    const got = played.captured ? `You won ${a(played.captured)} for it.` : '';
    return said('hung', moved
      ? `${san} puts your ${NAME[reply.captured]} where ${reply.san} takes it${got ? `. ${got}` : `${free ? ' for nothing' : ' and you come out behind'}.`}`
      : `${san} leaves your ${what} to be taken by ${reply.san}${got ? `. ${got}` : `${free ? ', for nothing' : ''}.`}`);
  }
  if (mate(x.before) > 0 && !(mate(x.after) > 0))
    return said('missedMate', `There was a forced mate, and ${san} lets it go.`, false);
  if (reply) {
    const found = facts(new Chess(played.after), reply).find((f) => f.kind === 'fork' || f.kind === 'pin' || f.kind === 'skewer');
    if (found && loses() && exchange(new Chess(reply.after), reply.to) <= 0)
      return said(found.kind === 'pin' ? 'pin' : 'fork', `${san} allows ${reply.san}, which ${yours(found.text)}.`);
  }
  const best = x.before.best ? tryMove(new Chess(x.fen), x.before.best) : null;
  if (best && uciOf(best) !== x.uci) {
    if (best.captured && captureGain(new Chess(x.fen), best) >= 1 && captureGain(new Chess(x.fen), best) > taken
      && pvGain(x.fen, x.before.lines[0]?.pv ?? [x.before.best]) >= 1)
      return said('capture', `${san} passes up a capture: taking their ${NAME[best.captured]} would have won material.`, false);
    const motif = facts(new Chess(x.fen), best).find((f) => f.kind === 'fork' || f.kind === 'pin' || f.kind === 'skewer');
    if (motif && pvGain(x.fen, x.before.lines[0]?.pv ?? []) >= 2) {
      const what = motif.kind === 'fork' ? 'a fork' : motif.kind === 'pin' ? 'a pin' : 'a skewer';
      return said(motif.kind === 'pin' ? 'pin' : 'fork', `${san} misses ${what} that would have won material.`, false);
    }
  }
  const net = Math.max(0, pvGain(played.after, pv) - taken);
  // The verdict is only news when this move changed it.
  const was = standing(winPercent(x.before.cp * sign));
  const is = standing(winPercent(x.after.cp * sign));
  // A small step over a border is not a change.
  const changed = is < was && winDrop(x.before, x.after, me) >= 8;
  const lost = net >= 1 ? `in the best line they win about ${worthOf(net)}` : changed ? VERDICT[is]! : '';
  const and = lost ? `, and ${lost}` : '';
  const own = weakens(x.fen, played);
  // When nothing concrete explains the slip, point at the idea behind the better move without naming it.
  const idea1 = x.named ? '' : ideaFor(x.fen, x.before.lines[0]?.pv ?? (x.before.best ? [x.before.best] : []));
  const nudge = idea1 ? ` Think about this: ${idea1[0]!.toLowerCase()}${idea1.slice(1)}` : '';
  /** Nothing concrete to name: the change of verdict if there was one, and an idea to look for. */
  const plain = () => said(phase, `${lost ? `${san} was not the strongest move here${and}.` : ''}${nudge}`.trim(), false);
  if (reply) {
    if (reply.captured) {
      const back = new Chess(reply.after).moves({ verbose: true }).some((r) => r.to === reply.to);
      // A plain exchange that changes nothing is no reason.
      if (!back) return said(phase, `${san} allows ${reply.san}, which takes your ${NAME[reply.captured]}${and}.`);
      if (lost) return said(phase, `${san} allows ${reply.san}, which takes your ${NAME[reply.captured]}. You can take back, but ${lost}.`);
    }
    const hit = targets(reply);
    if (hit.length) return said(phase, `After ${san} they have ${reply.san}, attacking ${list(hit)}${and}.`);
    const doing = facts(new Chess(played.after), reply).find((f) => f.kind === 'attack' || f.kind === 'check' || f.kind === 'threat');
    if (doing?.kind === 'attack' && exchange(new Chess(reply.after), reply.to) <= 0)
      return said(phase, `After ${san} they have ${reply.san}, which ${yours(doing.text)}${and}.`);
    if (doing?.kind === 'check' && lost) return said(phase, `${san} allows ${reply.san} with check${and}.`);
    if (own) return said(phase, `${san} ${own}${and}.`);
    // What their reply does, said from their side, and only if it is something concrete.
    const d = does(played.after, x.after.best, true);
    if (d.startsWith(`${reply.san} `)) {
      const rest = swapSides(d.slice(reply.san.length + 1).replace(/\.$/, ''));
      return said(phase, `${san} lets them play ${reply.san}, which ${rest}${and}.`);
    }
    return plain();
  }
  return own ? said(phase, `${san} ${own}${and}.`) : plain();
}

/** Why a slip is a slip. A slip that is only an inaccuracy also says what was better, since nobody takes it back. */
export function mistake(x: Moved & { named?: boolean; told?: ReadonlySet<Generic> }): Mistake {
  const r = slip(x);
  const best = x.named && x.before.best ? tryMove(new Chess(x.fen), x.before.best) : null;
  const d = best && uciOf(best) !== x.uci ? does(x.fen, x.before.best, false, x.told) : '';
  return best && d.startsWith(`${best.san} `)
    ? { ...r, text: `${r.text} A better move was ${best.san}, which ${d.slice(best.san.length + 1).replace(/\.$/, '')}.`.trim() } : r;
}

const a = (t: PieceSymbol) => `a ${NAME[t]}`;
const worthOf = (n: number) => (n >= 9 ? 'a queen' : n >= 5 ? 'a rook' : n >= 3 ? 'a piece' : n === 2 ? 'two pawns' : 'a pawn');

/** What the piece that just moved could win if it moved again. */
function targets(reply: Move): string[] {
  const after = new Chess(reply.after);
  if (after.inCheck()) return [];
  const free = toMove(after, reply.color);
  return free.moves({ square: reply.to, verbose: true })
    .filter((m) => m.captured && m.captured !== 'k' && captureGain(free, m) >= 1)
    .sort((a, b) => VALUE[b.captured!] - VALUE[a.captured!]).slice(0, 2)
    .map((m) => `your ${NAME[m.captured!]} on ${m.to}`);
}

/** What the move itself gives up, when that is plain to see. */
function weakens(fen: string, m: Move): string {
  const before = new Chess(fen);
  const me = m.color;
  const had = before.getCastlingRights(me);
  const has = new Chess(m.after).getCastlingRights(me);
  if ((had.k || had.q) && !has.k && !has.q && !m.flags.match(/[kq]/)) return 'gives up the right to castle';
  if (m.piece !== 'p' || m.captured) return '';
  const king = men(before, me).find((p) => p.type === 'k')!.square;
  if (king[0] !== 'd' && king[0] !== 'e' && rank(king, me) === 1 && Math.abs(king.charCodeAt(0) - m.from.charCodeAt(0)) <= 1)
    return 'loosens the pawns in front of your king';
  const waiting = men(before, me).filter((p) => (p.type === 'n' || p.type === 'b') && atHome(p.type, p.square, me)).length;
  if ('abgh'.includes(m.from[0]!) && waiting >= 2 && Number(fen.split(' ')[5]) <= 12)
    return 'is a side pawn move while your pieces are still at home';
  return '';
}

/** Reasons that fit any game: each is worth saying once. */
export type Generic = 'develop' | 'centre' | 'castle';
const GENERIC: [Generic, RegExp][] = [['develop', /brings your \w+ into the game/], ['centre', /puts a pawn in the centre/], ['castle', /takes your king out of the centre/]];

/** Marks the general reasons a sentence gives. */
export function heard(text: string, told: Set<Generic>) {
  for (const [key, said] of GENERIC) if (said.test(text)) told.add(key);
}

/** The general reasons the mover's earlier moves already had, read off the game so that nothing is stored. */
export function toldBefore(startFen: string, moves: string[], ply: number): Set<Generic> {
  const told = new Set<Generic>();
  const c = new Chess(startFen);
  for (const [i, uci] of moves.slice(0, ply).entries()) {
    // Only a move off the back rank, to the middle, or by two files can have had one.
    if ((ply - i) % 2 === 0 && (/^[a-h][18]/.test(uci) || /^..[de][45]/.test(uci))) heard(does(c.fen(), uci), told);
    if (!tryMove(c, uci)) break;
  }
  return told;
}

/**
 * What a sound move does, in facts. Empty when there is nothing certain to add. `concrete` leaves out
 * everything that could not be why the other side's move was bad: developing, castling, defending.
 */
export function does(fen: string, uci: string, concrete = false, told?: ReadonlySet<Generic>): string {
  const before = new Chess(fen);
  const me = before.turn();
  const m = tryMove(new Chess(fen), uci);
  if (!m) return '';
  const after = new Chess(m.after);
  if (after.isCheckmate()) return `${m.san} is checkmate.`;
  if (!concrete && before.moves().length === 1) return `${m.san} is the only legal move.`;
  const out: string[] = [];
  const stop = stopsMate(before, m);
  if (stop) out.push(stop);
  if (m.captured) {
    const net = captureGain(before, m);
    const what = m.flags.includes('e') ? 'a pawn in passing' : `their ${NAME[m.captured]} on ${m.to}`;
    out.push(net >= 1 ? `wins material by taking ${what}` : `takes ${what}`);
  }
  if (!concrete && !told?.has('castle') && (m.flags.includes('k') || m.flags.includes('q'))) out.push('takes your king out of the centre');
  const found = facts(before, m).filter((f: Fact) => f.kind !== 'takes' && f.kind !== 'near');
  /** Whose piece is whose: an opened line runs from yours to theirs. */
  const said = (f: Fact) => {
    if (f.kind === 'open') return theirs(f.text.replace('the line of the ', 'the line of your '));
    if (f.kind === 'uncover') return f.text.replace('from the ', 'from your ');
    // Promoting to something other than a queen is never the threat to talk about.
    if (f.kind === 'threat' && /=[RBN]/.test(f.text)) return 'threatens mate';
    return theirs(f.text);
  };
  // An attack or a fork only counts if the piece making it is safe.
  const safe = exchange(after, m.to) <= 0;
  for (const f of found) {
    if (concrete && f.kind === 'check') continue;
    if (safe || f.kind === 'check' || f.kind === 'open' || f.kind === 'uncover') out.push(said(f));
  }
  if (!m.captured) {
    // A square already spoken about is not named twice.
    out.push(...points(before, m).filter((p) => p !== stop && !out.some((said) => p.includes('pawn on') && said.includes(p.slice(-5)))));
  }
  if (!concrete && !m.captured && !m.promotion && out.length < 2 && !before.inCheck() && m.piece !== 'k' && exchange(toMove(before, other(me)), m.from) >= 1 && safe)
    out.push(`gets your ${NAME[m.piece]} out of danger`);
  if (!concrete && !m.captured && out.length < 2) {
    // A piece of yours that was attacked and undefended, now defended.
    for (const p of men(after, me)) {
      if (p.square === m.to || p.type === 'k') continue;
      if (before.attackers(p.square, other(me)).length && !before.attackers(p.square, me).length && after.attackers(p.square, me).includes(m.to as Square)) {
        out.push(`defends your ${NAME[p.type]} on ${p.square}`);
        break;
      }
    }
  }
  if (!concrete && safe && out.length < 2) {
    if ((m.piece === 'n' || m.piece === 'b') && atHome(m.piece, m.from, me)) {
      if (!told?.has('develop')) out.push(`brings your ${NAME[m.piece]} into the game`);
    } else if (m.piece === 'p' && ['d4', 'e4', 'd5', 'e5'].includes(m.to) && !told?.has('centre')) out.push('puts a pawn in the centre');
  }
  const proven = !m.captured && safe ? forced(m) : null;
  if (!out.length) return proven && !concrete ? `${m.san}. ${proven}` : '';
  // "attacks the rook and the pawn", not "attacks the rook and attacks the pawn".
  if (out[0]!.startsWith('attacks ') && out[1]?.startsWith('attacks ')) out[1] = out[1].slice('attacks '.length);
  // A second fact only when the two still make a short sentence.
  const two = list(out.slice(0, 2));
  const first = `${m.san} ${two.length > 80 ? out[0] : two}.`;
  return proven && !concrete ? `${first} ${proven}` : first;
}

/** Praise is for the hard ones only. */
export function praiseFor(cls: MoveClass, before: Analysis, fen: string, uci: string): string {
  if (cls === 'brilliant') return 'A brave one: it gives up material and still holds.';
  if (cls === 'great') return 'Well found, every other move was clearly worse.';
  if (cls !== 'best') return '';
  const c = new Chess(fen);
  const sign = c.turn() === 'w' ? 1 : -1;
  const m = tryMove(new Chess(fen), uci);
  const second = before.lines.find((l) => l.pv[0] !== before.best);
  if (!m || !second || c.inCheck() || (m.captured && captureGain(c, m) >= 1)) return '';
  const top = winPercent(before.cp * sign);
  return top - winPercent(second.cp * sign) >= 10 && top >= 30 && top <= 92 ? 'Good find: the next best move was clearly worse.' : '';
}

/** After a sound move: what it does, with praise when earned. */
export function why(cls: MoveClass, before: Analysis, fen: string, uci: string, told?: ReadonlySet<Generic>): string {
  const praised = praiseFor(cls, before, fen, uci);
  let what = does(fen, uci, false, told) || (cls === 'best' || cls === 'excellent' || cls === 'great' ? keeps(before, fen, uci) : '');
  // A check on its own is no reason for anything: say where it leads, or nothing.
  if (/^\S+ gives check\.$/.test(what)) what = praised ? leads(before, fen, uci) : '';
  return [what, praised].filter(Boolean).join(' ');
}

/** Where a check leads, when the engine's line goes on to mate or to a capture that wins material. */
function leads(before: Analysis, fen: string, uci: string): string {
  const line = before.lines.find((l) => l.pv[0] === uci);
  const c = new Chess(fen);
  const sign = c.turn() === 'w' ? 1 : -1;
  const check = tryMove(c, uci);
  if (!line || !check) return '';
  if (line.mate !== null && line.mate * sign > 0) return `${check.san} gives check and starts a forced mate.`;
  const only = c.moves().length === 1;
  const reply = line.pv[1] ? tryMove(c, line.pv[1]) : null;
  if (!reply || !line.pv[2]) return '';
  const next = new Chess(c.fen());
  const take = tryMove(c, line.pv[2]);
  // Taking back what the reply took wins nothing.
  if (!take?.captured || captureGain(next, take) - (reply.captured ? VALUE[reply.captured] : 0) < 1 || pvGain(fen, line.pv) < 1) return '';
  return `${check.san} gives check, and ${only ? 'after' : 'if'} ${reply.san}, ${take.san} takes their ${NAME[take.captured]}.`;
}

/** "Kh1 keeps you a rook ahead", when the next best move would have given material away. */
function keeps(before: Analysis, fen: string, uci: string): string {
  const c = new Chess(fen);
  const me = c.turn();
  const count = (color: Color) => men(c, color).reduce((s, p) => s + VALUE[p.type], 0);
  const lead = count(me) - count(other(me));
  const best = before.lines.find((l) => l.pv[0] === uci);
  const second = before.lines.find((l) => l.pv[0] !== uci);
  const m = tryMove(new Chess(fen), uci);
  if (lead < 3 || !best || !second || !m || pvGain(fen, best.pv) < 0 || pvGain(fen, second.pv) > -2) return '';
  return `${m.san} keeps you ${worthOf(lead)} ahead.`;
}

/** Slips with a plain tactical reason, which are worth a word even in the first moves. */
const CONCRETE: Lesson[] = ['hung', 'allowedMate', 'missedMate', 'capture', 'fork', 'pin'];

/** In the first moves a quick look is too rough to scold an opening choice: only concrete losses count. */
export const scolds = (ply: number, drop: number, cause: Lesson) => ply >= 10 || drop >= 15 || CONCRETE.includes(cause);

/** Whether the move is bad enough to hold the game. */
export function stops(cls: MoveClass, before: Evaluation, after: Evaluation, mover: Color): boolean {
  if (isSlip(cls) && cls !== 'inaccuracy') return true;
  // A forced mate handed over is always worth a word.
  const sign = mover === 'w' ? 1 : -1;
  return after.mate !== null && after.mate * sign < 0 && !(before.mate !== null && before.mate * sign < 0) && winDrop(before, after, mover) > 5;
}

/* Hints, in three steps: the idea, the piece, the move. */

export interface Hint { text: string; draw?: Draw }

export function hints(fen: string, pv: string[]): Hint[] {
  const c = new Chess(fen);
  const m = pv[0] ? tryMove(new Chess(fen), pv[0]) : null;
  if (!m) return [];
  const piece = `${NAME[m.piece]} on ${m.from}`;
  return [
    { text: idea(c, m, pv) },
    { text: `Look at your ${piece}.`, draw: { from: m.from, color: 'blue' } },
    { text: `The move is ${m.san}.`, draw: { from: m.from, to: m.to, color: 'blue' } },
  ];
}

/** The first hint, for a position, when it says something specific. */
export function ideaFor(fen: string, pv: string[]): string {
  const m = pv[0] ? tryMove(new Chess(fen), pv[0]) : null;
  const text = m ? idea(new Chess(fen), m, pv) : '';
  return /^A (quiet|pawn) move/.test(text) ? '' : text;
}

function idea(c: Chess, m: Move, pv: string[]): string {
  const fen = c.fen();
  const me = c.turn();
  if (c.inCheck()) return 'Find the safest way out of check.';
  const gain = pvGain(fen, pv);
  if (m.san.endsWith('#')) return 'There is a mate in one. Look at every check.';
  // A piece of theirs left unguarded matters more than one of yours that is attacked.
  if (m.captured && VALUE[m.captured] >= 3 && captureGain(c, m) >= VALUE[m.captured]) return 'One of their pieces can be taken for nothing.';
  if (m.piece !== 'k' && exchange(toMove(c, other(me)), m.from) >= 1 && !m.captured) return 'One of your pieces is in danger.';
  if (gain >= 2) {
    const clue = findClue(fen, pv.slice(0, 5));
    return clue ? clue.hint : lookFor(fen, pv.slice(0, 5));
  }
  if (m.flags.includes('k') || m.flags.includes('q')) return 'Think about the safety of your king.';
  if (m.captured) return 'Look at your captures.';
  const made = facts(c, m);
  const next = new Chess(m.after);
  if (exchange(next, m.to) <= 0) {
    if (made.some((f) => f.kind === 'attack' || f.kind === 'fork')) return 'You can attack something of theirs.';
    const guarded = men(next, me).some((p) => p.type !== 'k' && p.square !== m.to && c.attackers(p.square, other(me)).length
      && next.attackers(p.square, me).includes(m.to as Square) && !c.attackers(p.square, me).includes(m.from as Square));
    if (guarded) return 'Something of yours that is attacked could use another defender.';
  }
  if ((m.piece === 'n' || m.piece === 'b') && atHome(m.piece, m.from, me)) return 'Bring another piece into the game.';
  if (m.piece === 'p' && ['d4', 'e4', 'd5', 'e5', 'c4', 'c5'].includes(m.to)) return 'Fight for the centre with a pawn.';
  if (/\+$/.test(m.san)) return 'Look at your checks.';
  if (m.piece === 'r' && !fileOf(c, m.to[0]!).length) return 'A rook likes a file with no pawns.';
  if (m.piece === 'p') return 'A pawn move helps here.';
  return 'A quiet move is best here. Find a better square for a piece.';
}

/** The best line two or three moves deep, ending on your own move. */
export function demoLine(fen: string, pv: string[]): { fen: string; from: string; to: string; san: string }[] {
  const c = new Chess(fen);
  const out: { fen: string; from: string; to: string; san: string }[] = [];
  for (const u of pv.slice(0, 5)) {
    const m = tryMove(c, u);
    if (!m) break;
    out.push({ fen: m.after, from: m.from, to: m.to, san: m.san });
  }
  if (out.length % 2 === 0) out.pop();
  return out;
}

/* The end of the game: one lesson. */

export interface Takeaway { text: string; button?: string; path?: string }

const TIMES = ['', 'once', 'twice', 'three times', 'four times', 'five times', 'six times', 'seven times', 'eight times', 'nine times'];
const times = (n: number) => TIMES[n] ?? `${n} times`;

const LESSONS: Record<Lesson, { say: (n: string) => string; button: string; path: string }> = {
  hung: { say: (n) => `You left material to be taken ${n}.`, button: 'Lesson: piece safety', path: '/lesson/safety' },
  allowedMate: { say: (n) => `You let them get a mating attack ${n}.`, button: 'Lesson: seeing mate', path: '/lesson/mate1' },
  missedMate: { say: (n) => `You had a mate and missed it ${n}.`, button: 'Practise mates', path: '/puzzles/train/mateIn1' },
  fork: { say: (n) => `Forks and double attacks got past you ${n}.`, button: 'Lesson: forks', path: '/lesson/fork' },
  pin: { say: (n) => `Pins got past you ${n}.`, button: 'Lesson: pins', path: '/lesson/pin' },
  capture: { say: (n) => `You passed up winning captures ${n}.`, button: 'Practise winning pieces', path: '/puzzles/train/hangingPiece' },
  opening: { say: (n) => `You slipped in the opening ${n}.`, button: 'Lesson: opening basics', path: '/lesson/opening101' },
  endgame: { say: (n) => `You slipped in the endgame ${n}.`, button: 'Practise endgames', path: '/puzzles/train/endgame' },
  other: { say: (n) => `You missed their strongest reply ${n}.`, button: 'Practise checks and captures', path: '/practice/checks' },
};
const WEIGHT: Lesson[] = ['allowedMate', 'hung', 'missedMate', 'capture', 'fork', 'pin', 'opening', 'endgame', 'other'];

/** The commonest cause; between equals, the more serious one. */
export function takeaway(causes: Lesson[], moves: number): Takeaway | null {
  if (moves < 4) return null;
  if (!causes.length) return { text: 'No serious mistakes this game. Well played.' };
  const count = (l: Lesson) => causes.filter((x) => x === l).length;
  const top = [...WEIGHT].sort((a, b) => count(b) - count(a))[0]!;
  const l = LESSONS[top];
  return { text: l.say(times(count(top))), button: l.button, path: l.path };
}

/* Strength: two wins in a row raise it by 100, two losses lower it. */

export interface CoachRun { step: number; run: number }

export const coachElo = (rating: number, c?: CoachRun) => nearestLevel(rating + (c?.step ?? 0) * 100);

/** How the coach's strength stands against yours: set by hand, moved by results, or matched. */
export function coachLabel(elo: number, matched: number, c?: CoachRun): string {
  if (elo !== matched) return elo > matched ? 'Stronger than you' : 'Easier than you';
  const step = c?.step ?? 0;
  return step > 0 ? 'Stepped up after your wins' : step < 0 ? 'Eased off after your losses' : 'Matched to you';
}

export function afterResult(c: CoachRun | undefined, score: number): CoachRun {
  const { step, run } = c ?? { step: 0, run: 0 };
  if (score === 0.5) return { step, run: 0 };
  const next = score === 1 ? Math.max(0, run) + 1 : Math.min(0, run) - 1;
  if (next >= 2) return { step: Math.min(20, step + 1), run: 0 };
  if (next <= -2) return { step: Math.max(-20, step - 1), run: 0 };
  return { step, run: next };
}


