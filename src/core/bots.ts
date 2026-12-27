import roster from '#bots';
import openings from '#openings';
import { UNHINGED } from '../content/unhinged';
import type { Bot, Style } from '#bots';
import { Chess, type Move, type Square } from 'chess.js';
import { posKey, uciOf, VALUE } from './chess';
import { winPercent } from './classify';
import { buildLine } from './pgn';

/**
 * The opponents come from content/bots.mjs. A style only chooses between moves the strength model
 * rates about equally, so it should not change how strong the opponent is.
 */
export type { Bot, Style };
export const BOTS: Bot[] = [...roster, ...UNHINGED];

const distance = (a: Square, b: Square) =>
  Math.max(Math.abs(a.charCodeAt(0) - b.charCodeAt(0)), Math.abs(Number(a[1]) - Number(b[1])));
const kingOf = (c: Chess, color: 'w' | 'b') => c.board().flat().find((p) => p && p.type === 'k' && p.color === color)!.square;
const forward = (m: Move) => (Number(m.to[1]) - Number(m.from[1])) * (m.color === 'w' ? 1 : -1);
/** How far up the board a square is, from 1 for the mover's home rank. */
const rank = (sq: Square, color: 'w' | 'b') => (color === 'w' ? Number(sq[1]) : 9 - Number(sq[1]));
const other = (color: 'w' | 'b') => (color === 'w' ? 'b' : 'w');
const develops = (m: Move) => (m.piece === 'n' || m.piece === 'b') && rank(m.from, m.color) === 1;
const attacked = (m: Move) => new Chess(m.after).isAttacked(m.to, other(m.color));
const defended = (m: Move) => new Chess(m.after).isAttacked(m.to, m.color);
const heavy = (c: Chess) => c.board().flat().reduce((s, p) => s + (p && 'nbrq'.includes(p.type) ? VALUE[p.type] : 0), 0);
const central = (sq: Square) => 'cdef'.includes(sq[0]!) && '3456'.includes(sq[1]!);
/** The moved piece now attacks something bigger than itself, or something nothing defends. */
function threatens(m: Move): boolean {
  const after = new Chess(m.after);
  return after.board().flat().some((p) => p && p.color !== m.color && p.type !== 'k'
    && after.attackers(p.square, m.color).includes(m.to)
    && (VALUE[p.type] > VALUE[m.piece] || !after.isAttacked(p.square, p.color)));
}

interface StyleRule {
  label: string;
  /** How much this style likes a move. Higher is liked more. */
  like: (m: Move, before: Chess) => number;
  /** Share of moves on which the preference is applied; tuned so strength does not change. */
  weight: number;
  /** The same share from 1400 up. */
  strong: number;
}

export const STYLES: Record<Style, StyleRule> = {
  attacker: {
    label: 'Attacker', weight: 0.7, strong: 0.45,
    like: (m, before) => {
      const king = kingOf(before, other(m.color));
      return (m.san.includes('+') ? 4 : 0) + distance(m.from, king) - distance(m.to, king) + (m.piece !== 'p' && distance(m.to, king) <= 2 ? 2 : 0);
    },
  },
  // Only even swaps: preferring every capture also made it pick up loose pieces and play stronger.
  trader: { label: 'Trader', weight: 1, strong: 0.7, like: (m) => (m.captured && VALUE[m.captured] === VALUE[m.piece] && attacked(m) ? 4 : 0) },
  solid: {
    label: 'Solid', weight: 0.4, strong: 1,
    like: (m) => (m.san.startsWith('O-O') ? 5 : 0) + (defended(m) ? 2 : 0) - (attacked(m) ? 2 : 0) - (m.piece === 'p' ? Math.max(0, forward(m) - 1) + 1 : 0),
  },
  gambit: {
    label: 'Gambit', weight: 1, strong: 1,
    like: (m) => (m.piece === 'p' && attacked(m) ? 4 : 0) + (develops(m) ? 3 : 0) + (m.san.includes('+') ? 1 : 0),
  },
  endgame: {
    label: 'Endgame', weight: 1, strong: 0.4,
    like: (m, before) => (m.captured === 'q' ? 6 : m.captured && VALUE[m.captured] === VALUE[m.piece] ? 2 : 0)
      + (heavy(before) <= 20 && m.piece === 'k' && central(m.to) ? 4 : 0) + (heavy(before) <= 20 && m.piece === 'p' ? 2 : 0),
  },
  positional: {
    label: 'Positional', weight: 0.6, strong: 0.5,
    like: (m) => (develops(m) ? 4 : 0) + (central(m.to) ? 2 : 0) + (m.san.startsWith('O-O') ? 4 : 0) - (m.piece === 'q' ? 2 : 0),
  },
  trapper: { label: 'Trapper', weight: 0.6, strong: 1, like: (m) => (threatens(m) ? 4 : 0) },
  wild: {
    label: 'Wild', weight: 0.45, strong: 1,
    like: (m) => (attacked(m) ? 3 : 0) + (m.san.includes('+') ? 2 : 0) + (m.captured ? 1 : 0) + (m.piece === 'p' && forward(m) === 2 ? 1 : 0),
  },
  counter: {
    label: 'Counterattacker', weight: 1, strong: 1,
    // Hits whatever has crossed into its half.
    like: (m) => (m.captured && rank(m.to, m.color) <= 4 ? 4 : 0) + (rank(m.to, m.color) <= 4 && threatens(m) ? 2 : 0),
  },
  defender: {
    label: 'Defender', weight: 0.7, strong: 1,
    like: (m, before) => {
      const king = kingOf(before, m.color);
      return m.piece === 'k' ? (m.san.startsWith('O-O') ? 5 : -1) : distance(m.from, king) - distance(m.to, king) + (defended(m) ? 1 : 0);
    },
  },
  pawnstorm: {
    label: 'Pawn storm', weight: 1, strong: 1,
    like: (m, before) => (m.piece === 'p'
      ? 2 + forward(m) + (Math.abs(m.to.charCodeAt(0) - kingOf(before, other(m.color)).charCodeAt(0)) <= 1 ? 2 : 0) : 0),
  },
  knights: { label: 'Knights', weight: 1, strong: 1, like: (m) => (m.piece === 'n' ? 3 + (central(m.to) ? 2 : 0) : 0) - (m.captured === 'n' ? 2 : 0) },
  bishops: {
    label: 'Bishops', weight: 1, strong: 1,
    like: (m) => (m.piece === 'b' ? 4 : 0) - (m.piece === 'b' && m.captured === 'n' ? 3 : 0) + (m.captured === 'b' ? -1 : 0),
  },
  queen: { label: 'Queen', weight: 1, strong: 1, like: (m) => (m.piece === 'q' ? 4 : 0) - (m.captured === 'q' ? 4 : 0) },
  rush: { label: 'Rusher', weight: 1, strong: 1, like: (m) => (m.piece === 'k' ? 0 : forward(m) + (rank(m.to, m.color) >= 5 ? 2 : 0)) },
  balanced: { label: 'Balanced', weight: 1, strong: 0, like: () => 0 },
};

export const findBot = (id: string | undefined) => BOTS.find((b) => b.id === id);
/** The computer with no character of its own. "Coach" is kept for coach lessons. */
export const PLAIN_BOT = 'Practice bot';
export const opponentName = (g: { bot?: string; botElo?: number; lesson?: boolean }) => `${findBot(g.bot)?.name ?? (g.lesson ? 'Coach' : PLAIN_BOT)} ${g.botElo}`;

/** How far apart in centipawns two moves may be for style to choose between them. */
export const STYLE_MARGIN = 25;

/** Of the moves about as good as `chosen`, the one the style likes best. */
export function restyle(
  style: Style, fen: string, chosen: string, allowed: { uci: string; loss: number }[], rng: () => number = Math.random,
): string {
  const rule = STYLES[style];
  const own = allowed.find((a) => a.uci === chosen);
  if (!own || rng() >= rule.weight) return chosen;
  const before = new Chess(fen);
  const legal = new Map(before.moves({ verbose: true }).map((m) => [uciOf(m), m]));
  const liking = (uci: string) => (legal.has(uci) ? rule.like(legal.get(uci)!, before) : -Infinity);
  let best = chosen;
  let score = liking(chosen);
  for (const a of allowed) {
    if (Math.abs(a.loss - own.loss) > STYLE_MARGIN) continue;
    const s = liking(a.uci);
    if (s > score) { best = a.uci; score = s; }
  }
  return best;
}

/** Win% a restyled move may give up, and gain, against the engine's own choice. */
export const STYLE_DROP = 2;
export const STYLE_GAIN = 3;

/**
 * From 1400 up: of the best lines, a move the style likes better than `chosen` whose winning
 * chances are about the same. `chosen` stays when it is not among the lines.
 */
export function restyleStrong(style: Style, fen: string, chosen: string, lines: { cp: number; pv: string[] }[]): string {
  const sign = fen.split(' ')[1] === 'w' ? 1 : -1;
  const own = lines.find((l) => l.pv[0] === chosen);
  if (!own) return chosen;
  const before = new Chess(fen);
  const legal = new Map(before.moves({ verbose: true }).map((m) => [uciOf(m), m]));
  const liking = (uci: string) => (legal.has(uci) ? STYLES[style].like(legal.get(uci)!, before) : -Infinity);
  const base = winPercent(sign * own.cp);
  let best = chosen;
  let score = liking(chosen);
  for (const l of lines) {
    const gain = winPercent(sign * l.cp) - base;
    if (gain < -STYLE_DROP || gain > STYLE_GAIN) continue;
    const s = liking(l.pv[0]!);
    if (s > score) { best = l.pv[0]!; score = s; }
  }
  return best;
}

const books = new Map<string, Map<string, string[]>>();

function book(ids: string[]) {
  const key = ids.join();
  let found = books.get(key);
  if (!found) {
    found = new Map();
    for (const o of openings.filter((x) => ids.includes(x.id)))
      for (const line of o.lines)
        for (const m of buildLine(line.pgn)) {
          const list = found.get(posKey(m.before)) ?? [];
          if (!list.includes(m.uci)) list.push(m.uci);
          found.set(posKey(m.before), list);
        }
    books.set(key, found);
  }
  return found;
}

/** A move from the bot's openings, for as long as the position is in one of their lines. */
export function bookMove(bot: Bot, fen: string, rng: () => number = Math.random): string | null {
  const ids = bot.openings[fen.split(' ')[1] === 'w' ? 'white' : 'black'];
  const moves = book(ids).get(posKey(fen));
  return moves?.length ? moves[Math.floor(rng() * moves.length)]! : null;
}

/** The strongest label checked against how often real players go wrong, see scripts/human-check.test.ts. */
export const MEASURED_TO = 2150;

/** Beyond this the engine's own scale is rough, so strengths read "about". */
export const eloText = (elo: number) => (elo > 2400 ? `about ${elo}` : `${elo}`);

/** The section holding the opponent closest to a rating. */
export const groupAt = (bots: Bot[], elo: number) =>
  bots.reduce((a, b) => (Math.abs(b.elo - elo) < Math.abs(a.elo - elo) ? b : a)).group;

/** The roster grouped for the picker, in the order groups first appear from weakest to strongest. */
export function grouped(bots: Bot[]): [string, Bot[]][] {
  const out = new Map<string, Bot[]>();
  for (const b of [...bots].sort((a, b) => a.elo - b.elo)) out.set(b.group, [...(out.get(b.group) ?? []), b]);
  // Specialists span every level, so they go last.
  return [...out].sort(([a], [b]) => Number(a === 'Specialists') - Number(b === 'Specialists'));
}

export const recommended = (bots: Bot[], elo: number) =>
  [...bots].sort((a, b) => Math.abs(a.elo - elo) - Math.abs(b.elo - elo)).slice(0, 3).sort((a, b) => a.elo - b.elo);
