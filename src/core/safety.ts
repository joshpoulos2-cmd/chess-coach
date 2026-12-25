import { Chess, type Move, type Square } from 'chess.js';
import { captureGain, exchange, NAME, pvGain, tryMove, VALUE } from './chess';
import { facts } from './why';

/**
 * "Is it safe?": the board facts behind it. The verdicts come from public/data/safe.json, checked
 * by the engine (scripts/build-safe.test.ts); everything said about them is read off the board here.
 */

/** [move, replies that punish it ('' when the move is safe), the engine's line after it] */
export type SafeCand = [string, string?, string?];
/** [position, moves to ask about, where it came from] */
export type SafeRow = [string, SafeCand[], string];
export const isSafeCand = (c: SafeCand) => !c[1];

/** What the move itself takes off the board. */
const taken = (m: Move) => (m.captured ? VALUE[m.captured] : 0) + (m.promotion ? VALUE[m.promotion] - 1 : 0);

/** No capture afterwards wins material, and there is no mate in one. */
export function staticallySafe(fen: string, uci: string): boolean {
  const c = new Chess(fen);
  const m = tryMove(c, uci);
  if (!m) return false;
  return !c.moves({ verbose: true }).some((r) => r.san.endsWith('#') || (!!r.captured && captureGain(c, r) - taken(m) >= 1));
}

/** The material side of "unsafe": a mate, or a line that leaves the mover at least two points down. */
export function materialLoss(fen: string, uci: string, pv: string[]): boolean {
  const c = new Chess(fen);
  const m = tryMove(c, uci);
  if (!m || !pv.length) return false;
  if (mates(c.fen(), pv)) return true;
  const reply = tryMove(new Chess(c.fen()), pv[0]!);
  if (!reply) return false;
  if (reply.captured && captureGain(c, reply) - taken(m) >= 2) return true;
  return pvGain(c.fen(), pv) - taken(m) >= 2;
}

/** The position at the end of the line, when the line is a mate delivered by the first mover. */
function mates(fen: string, pv: string[]): Chess | null {
  const c = new Chess(fen);
  for (let i = 0; i < pv.length; i++) {
    if (!tryMove(c, pv[i]!)) return null;
    if (c.isCheckmate()) return i % 2 === 0 ? c : null;
  }
  return null;
}

/** A king on its own back rank, mated along it by a rook or queen, hemmed in by its own pieces. */
export function backRankMate(c: Chess): boolean {
  if (!c.isCheckmate()) return false;
  const loser = c.turn();
  const king = c.board().flat().find((p) => p && p.type === 'k' && p.color === loser)!.square;
  const rank = loser === 'w' ? '1' : '8';
  if (king[1] !== rank) return false;
  const checkers = c.attackers(king, loser === 'w' ? 'b' : 'w');
  if (!checkers.some((s) => s[1] === rank && 'rq'.includes(c.get(s)!.type))) return false;
  const next = loser === 'w' ? '2' : '7';
  const front = [-1, 0, 1].map((d) => king.charCodeAt(0) + d).filter((f) => f >= 97 && f <= 104)
    .map((f) => (String.fromCharCode(f) + next) as Square);
  const own = front.filter((s) => c.get(s)?.color === loser).length;
  return own >= 2 && front.every((s) => c.get(s)?.color === loser || c.isAttacked(s, loser === 'w' ? 'b' : 'w'));
}

export type ReasonCode = 'backrank' | 'mate' | 'undefended' | 'fork' | 'discovered' | 'pin' | 'skewer' | 'exchange' | 'material';
export const REASON_NAME: Record<ReasonCode, string> = {
  backrank: 'back rank', mate: 'mate', undefended: 'undefended piece', fork: 'fork', discovered: 'discovered attack',
  pin: 'pin', skewer: 'skewer', exchange: 'outnumbered piece', material: 'loose material',
};
export interface Reason { code: ReasonCode; text: string }

/**
 * Where the mover's most valuable casualty stood, and how far into the line it fell. None when the
 * line wins back as much elsewhere, since then nothing is simply lost.
 */
function victim(after: Chess, pv: string[]): { square: Square; type: Move['piece']; ply: number } | null {
  const c = new Chess(after.fen());
  const me = after.turn() === 'w' ? 'b' : 'w';
  // Where each of the mover's pieces started, followed through its own moves.
  const origin = new Map<Square, Square>();
  let best: { square: Square; type: Move['piece']; ply: number } | null = null;
  let back = 0;
  for (let ply = 0; ply < Math.min(pv.length, 7); ply++) {
    const m = tryMove(c, pv[ply]!);
    if (!m) break;
    if (m.color === me) {
      origin.set(m.to, origin.get(m.from) ?? m.from);
      if (m.captured) back = Math.max(back, VALUE[m.captured]);
    } else if (m.captured && !m.flags.includes('e') && (!best || VALUE[m.captured] > VALUE[best.type]))
      best = { square: origin.get(m.to) ?? m.to, type: m.captured, ply };
  }
  return best && back < VALUE[best.type] ? best : null;
}

/** Why the line after `uci` hurts. Only what can be shown on the board is named. */
export function reasonFor(fen: string, uci: string, pv: string[]): Reason {
  const c = new Chess(fen);
  const me = c.turn();
  const m = tryMove(c, uci)!;
  const after = new Chess(c.fen());
  const reply = tryMove(c, pv[0]!)!;
  const end = mates(after.fen(), pv);
  if (end) {
    const line = pv.length === 1 || end.fen() === reply.after ? reply.san : null;
    if (backRankMate(end)) return { code: 'backrank', text: line ? `${line} is mate on the back rank. The king is shut in.` : `It allows ${reply.san} and then mate on the back rank.` };
    return { code: 'mate', text: line ? `${line} is mate.` : `It allows ${reply.san} with a forced mate.` };
  }

  // A direct capture is judged on the square itself; anything later, on the whole line.
  const direct = reply.captured && captureGain(after, reply) - taken(m) >= 2 && !reply.flags.includes('e');
  const lost = direct ? { square: reply.to, type: reply.captured!, ply: 0 } : victim(after, pv);
  if (lost) {
    const piece = `the ${NAME[lost.type]} on ${lost.square}`;
    const guarded = lost.square !== m.to && new Chess(fen).attackers(lost.square, me).includes(m.from)
      && !after.attackers(lost.square, me).includes(m.to);
    const left = guarded ? ` ${m.san} stops the ${NAME[m.piece]} guarding it.` : '';
    if (direct) {
      if (!after.attackers(lost.square, me).length) return { code: 'undefended', text: `${cap(piece)} has no defender: ${reply.san} takes it.${left}` };
      return { code: 'exchange', text: `${cap(piece)} is defended, but ${reply.san} still wins material.${left}` };
    }
    const found = facts(after, reply);
    // A later capture must be the piece the reply's pattern points at.
    const aimed = (kind: string) => found.find((f) => f.kind === kind && f.at.includes(lost.square));
    if (lost.ply > 0 && aimed('fork')) return { code: 'fork', text: `${reply.san} is a fork, and ${piece} falls.` };
    const uncovered = aimed('open') ?? (lost.ply > 0 ? found.find((f) => f.kind === 'uncover' || f.kind === 'double') : undefined);
    if (lost.ply > 0 && uncovered) return { code: 'discovered', text: `${reply.san} is a discovered ${uncovered.kind === 'open' ? 'attack' : 'check'}, and ${piece} falls.${left}` };
    if (lost.ply > 0 && aimed('pin')) return { code: 'pin', text: `${reply.san} pins, and ${piece} is lost.` };
    if (lost.ply > 0 && aimed('skewer')) return { code: 'skewer', text: `${reply.san} skewers, and ${piece} is lost.` };
  }
  return { code: 'material', text: `${reply.san} starts a line that wins material.${lost ? ` You lose the ${NAME[lost.type]} on ${lost.square}.` : ''}` };
}

const cap = (s: string) => s[0]!.toUpperCase() + s.slice(1);

/** What makes a safe move safe, as far as the board shows it. */
export function whySafe(fen: string, uci: string): string {
  const c = new Chess(fen);
  const m = tryMove(c, uci)!;
  const hits = c.moves({ verbose: true }).filter((r) => r.to === m.to && r.captured);
  if (!hits.length) return `Nothing can take on ${m.to}, and no capture elsewhere wins material.`;
  if (exchange(c, m.to) - taken(m) <= 0) return `${m.to} can be taken, but the trade does not leave you behind.`;
  return 'The engine finds nothing that wins material or gets at your king.';
}

export interface SafeItem { fen: string; from: string; /** One move to judge, or two or three to choose from. */ cands: SafeCand[] }

const shuffled = <T>(list: T[], rng: () => number) => {
  const a = [...list];
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rng() * (i + 1)); [a[i], a[j]] = [a[j]!, a[i]!]; }
  return a;
};
const first = (c: SafeCand) => c[2]!.split(' ');
const simple = (fen: string, c: SafeCand) => ['undefended', 'exchange', 'mate', 'backrank'].includes(reasonFor(fen, c[0], first(c)).code);

/**
 * A round. Level 1: one move, and unsafe ones lose to a direct capture or mate. Level 2: one move,
 * any reason. Level 3: choose between two. Level 4: between three. Level 1 and 2 are half safe.
 */
export function safeRound(rows: SafeRow[], level: number, n: number, rng: () => number = Math.random): SafeItem[] {
  const out: SafeItem[] = [];
  const wantSafe = shuffled(Array.from({ length: n }, (_, i) => i < n / 2), rng);
  for (const [fen, cands, from] of shuffled(rows, rng)) {
    if (out.length >= n) break;
    const safe = shuffled(cands.filter(isSafeCand), rng);
    const unsafe = shuffled(cands.filter((c) => !isSafeCand(c)), rng);
    if (!safe.length) continue;
    if (level >= 3) {
      if (unsafe.length < level - 2) continue;
      out.push({ fen, from, cands: shuffled([safe[0]!, ...unsafe.slice(0, level - 2)], rng) });
    } else if (wantSafe[out.length]) {
      out.push({ fen, from, cands: [safe[0]!] });
    } else {
      // Level 2 leans towards the reasons that are not a plain capture.
      const easy = unsafe.filter((c) => simple(fen, c));
      const hard = unsafe.filter((c) => !easy.includes(c));
      const pick = level === 1 ? easy[0] : hard[0] ?? (rng() < 0.25 ? easy[0] : undefined);
      if (pick) out.push({ fen, from, cands: [pick] });
    }
  }
  return out;
}

let rows: Promise<SafeRow[]> | null = null;
export function loadSafe(): Promise<SafeRow[]> {
  rows ??= fetch(`${import.meta.env.BASE_URL}data/safe.json`).then((r) => {
    if (!r.ok) throw new Error('The position file is missing. Reconnect once and reload.');
    return r.json() as Promise<SafeRow[]>;
  }).catch((e) => { rows = null; throw e; });
  return rows;
}
