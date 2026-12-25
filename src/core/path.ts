// The opening path: each opening is a trail of short units, built from its lines.
import bites from '#bites';
import openings, { type Opening } from '#openings';
import type { OpeningBites } from '#bites';
import { posKey } from './chess';
import { buildLine, type LineMove } from './pgn';
import { lineKey, openingVs } from './repertoire';
import type { Profile } from './types';

export interface Unit {
  openingId: string;
  /** Place in the path, from 0. */
  n: number;
  /** Stable id for stored crowns. */
  key: string;
  title: string;
  /** Completes "You can now ...". */
  goal: string;
  /** Index of the line in the opening. */
  line: number;
  /** Half moves of the line this unit teaches, 1 based and inclusive. */
  from: number;
  to: number;
  moves: LineMove[];
}

export const sideOf = (o: Opening) => (o.side === 'white' ? 'w' : 'b');
export const linesOf = (o: Opening): LineMove[][] => {
  let found = cache.get(o);
  if (!found) cache.set(o, found = o.lines.map((l) => { try { return buildLine(l.pgn); } catch { return []; } }));
  return found;
};
const cache = new WeakMap<Opening, LineMove[][]>();

/** Own moves in a unit's stretch of the line. */
export const ownMoves = (o: Opening, u: Pick<Unit, 'moves' | 'from' | 'to'>) =>
  u.moves.slice(u.from - 1, u.to).filter((m) => m.before.split(' ')[1] === sideOf(o));

const PART = 6;

/** Without written units, each line is cut into short stretches; stretches already taught are skipped. */
function fromLines(o: Opening): Omit<Unit, 'n' | 'key'>[] {
  const taught = new Set<string>();
  return linesOf(o).flatMap((moves, line) => {
    const parts: [number, number][] = [];
    for (let from = 1; from <= moves.length; from += PART) parts.push([from, Math.min(moves.length, from + PART - 1)]);
    const last = parts.at(-1);
    if (parts.length > 1 && last![1] - last![0] < 2) { parts.pop(); parts.at(-1)![1] = moves.length; }
    return parts.flatMap(([from, to], i) => {
      const fresh = ownMoves(o, { moves, from, to }).filter((m) => !taught.has(posKey(m.before) + m.uci));
      for (const m of fresh) taught.add(posKey(m.before) + m.uci);
      if (!fresh.length) return [];
      const name = o.lines[line]!.name;
      return [{
        openingId: o.id, line, from, to, moves,
        title: parts.length > 1 ? `${name}, part ${i + 1}` : name,
        goal: `play ${fresh.map((m) => m.san).join(', ')} in the ${name}`,
      }];
    });
  });
}

function written(o: Opening, data: OpeningBites | undefined): Omit<Unit, 'n' | 'key'>[] {
  return (data?.units ?? []).flatMap((u) => {
    const line = typeof u.line === 'number' ? u.line : o.lines.findIndex((l) => l.name === u.line);
    const moves = linesOf(o)[line] ?? [];
    const [from, to] = [Math.max(1, u.plies[0]), Math.min(moves.length, u.plies[1])];
    if (from > to || !ownMoves(o, { moves, from, to }).length) return [];
    return [{ openingId: o.id, line, from, to, moves, title: u.title, goal: u.goal }];
  });
}

export function unitsOf(o: Opening, data: OpeningBites | undefined = bites[o.id]): Unit[] {
  const list = written(o, data);
  return (list.length ? list : fromLines(o)).map((u, n) => ({ ...u, n, key: `${o.id}:${u.line}:${u.from}-${u.to}` }));
}

/** Crowns: 1 learned, 2 recalled, 3 fast and clean. Lines learned before the path count too. */
export function crownOf(p: Profile, u: Unit): number {
  const stored = p.units?.[u.key]?.c ?? 0;
  const line = p.lines[lineKey(u.openingId, u.line)];
  const earned = !line?.learned ? 0 : line.streak >= 3 ? 3 : line.streak >= 1 ? 2 : 1;
  return Math.max(stored, earned);
}

export const unlocked = (p: Profile, units: Unit[], n: number) =>
  n === 0 || crownOf(p, units[n]!) > 0 || crownOf(p, units[n - 1]!) > 0;
export const currentUnit = (p: Profile, units: Unit[]) => units.find((u) => crownOf(p, u) === 0) ?? null;

/** For about 1000: the Italian as White and one simple answer each to 1.e4 and 1.d4. */
export const STARTERS = { white: 'italian', e4: 'e5', d4: 'qgd' } as const;

/** The openings the path walks through: your repertoire, with the starters filling any gap. */
export function pathOpenings(p: Profile, list: Opening[] = openings): Opening[] {
  const mine = p.repertoire.flatMap((id) => list.find((o) => o.id === id) ?? []);
  // Should a starter ever be missing, the first opening that fills the slot stands in.
  const slot = (fit: (o: Opening) => boolean, id: string) => mine.find(fit) ?? list.find((o) => o.id === id) ?? list.find(fit);
  const core = [
    slot((o) => o.side === 'white', STARTERS.white),
    slot((o) => o.side === 'black' && openingVs(o) === 'e4', STARTERS.e4),
    slot((o) => o.side === 'black' && openingVs(o) === 'd4', STARTERS.d4),
  ].flatMap((o) => o ?? []);
  return [...core, ...mine.filter((o) => !core.includes(o))];
}

/** The next unit to learn, taking the path's openings in turn; when all are learned, the weakest. */
export function nextUnit(p: Profile, list: Opening[] = openings): { opening: Opening; unit: Unit; learn: boolean } | null {
  const all = pathOpenings(p, list).map((opening) => ({ opening, units: unitsOf(opening) }));
  const open = all.flatMap(({ opening, units }) => {
    const unit = currentUnit(p, units);
    return unit ? [{ opening, unit, done: units.filter((u) => crownOf(p, u) > 0).length }] : [];
  }).sort((a, b) => a.done - b.done)[0];
  if (open) return { opening: open.opening, unit: open.unit, learn: true };
  const weak = all.flatMap(({ opening, units }) => units.map((unit) => ({ opening, unit })))
    .sort((a, b) => crownOf(p, a.unit) - crownOf(p, b.unit) || (p.units?.[a.unit.key]?.t ?? 0) - (p.units?.[b.unit.key]?.t ?? 0))[0];
  return weak ? { ...weak, learn: false } : null;
}

export interface Deviation {
  openingId: string;
  /** Half move at which the game left the lines, from 0. */
  ply: number;
  byYou: boolean;
  fen: string;
  accept: string[];
  main: LineMove;
}

type Followed = { userColor: 'white' | 'black'; moves: string[]; startFen: string; book?: string };

/** Where a game left the lines of one of these openings, if it followed one for a while first. */
export function leftLine(
  game: Followed, list: Opening[],
): Deviation | null {
  let best: (Deviation & { depth: number }) | null = null;
  for (const o of list.filter((x) => x.side === game.userColor)) {
    let lines = linesOf(o).filter((l) => l[0]?.before === game.startFen);
    let ply = 0;
    for (; ply < game.moves.length; ply++) {
      const on = lines.filter((l) => l[ply]?.uci === game.moves[ply]);
      if (!on.length) break;
      lines = on;
    }
    const next = lines.flatMap((l) => l[ply] ?? []);
    // Leaving after move two or later, with the line still having something to say.
    // A Play it game begins on the path, so leaving it at once still counts.
    if (ply < (game.book ? 2 : 3) || ply >= game.moves.length || !next.length || (best && best.depth >= ply)) continue;
    const main = next[0]!;
    best = {
      depth: ply, openingId: o.id, ply, byYou: main.before.split(' ')[1] === sideOf(o), fen: main.before,
      accept: [...new Set(next.map((m) => m.uci))], main,
    };
  }
  if (!best) return null;
  const { depth: _, ...found } = best;
  return found;
}

/** How a game's opening went against the lines you study, in one sentence. */
export function openingNote(game: Followed, list: Opening[]): string | null {
  const left = leftLine(game, list);
  const name = (id: string) => list.find((o) => o.id === id)!.name;
  if (left) {
    const n = Math.floor(left.ply / 2) + 1;
    return left.byYou
      ? `Opening: you left the ${name(left.openingId)} at move ${n}. The line plays ${left.main.san}; that position is now in your reviews.`
      : `Opening: your opponent left the ${name(left.openingId)} at move ${n}. Everything you played up to there was in the line.`;
  }
  const held = list.filter((o) => o.side === game.userColor).find((o) => linesOf(o).some((l) => {
    const n = Math.min(l.length, game.moves.length);
    return n >= 6 && l[0]!.before === game.startFen && l.slice(0, n).every((m, i) => m.uci === game.moves[i]);
  }));
  return held ? `Opening: you stayed in the ${held.name} to the end of the line.` : null;
}

/** An opponent that keeps to one opening's lines while the position matches. */
export const bookOpponent = (id: string) => ({
  id: 'book', name: 'Coach', elo: 0, style: 'balanced' as const, group: '', blurb: '',
  openings: { white: [id], black: [id] }, lines: { start: '', win: '', lose: '' },
});
