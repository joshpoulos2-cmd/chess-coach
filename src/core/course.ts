// The whole course as one trail: every track unit and the units of your openings, in one order.
import openings, { type Opening } from '#openings';
import { placeOf } from './begun';
import { crownOf, pathOpenings, unitsOf, unlocked, type Unit } from './path';
import { startStage } from './roadmap';
import { openIn, trackIcon, unitCrowns, unitsIn, type Section, type Track } from './tracks';
import type { Profile } from './types';

/** Which subject goes first within a level; the others take their turn in this order. */
const SUBJECTS = ['tactics', 'endgames', 'middlegame', 'calculation', 'attack', 'strategy'];
const OPENINGS_PER_SECTION = 2;
/**
 * What opens a level, in this order: short and useful first. Everything else at the level follows,
 * the subjects taking turns, so long play-outs and rarer endings come later.
 */
const FIRST: Record<number, string[]> = {
  1: ['tactics-free', 'tactics-fork', 'defence-threats', 'endgames-mates', 'defence-early'],
  2: ['tactics-pin', 'tactics-mate', 'tactics-line', 'calculation-routine', 'middlegame-start', 'tactics-trap'],
  3: ['tactics-defender', 'calculation-candidates', 'middlegame-breaks', 'attack-finishing', 'tactics-advanced'],
};

export interface Stop {
  key: string;
  /** The unit id of a track, or the opening's unit number. */
  ref: string;
  kind: 'unit' | 'opening';
  title: string;
  /** Completes "you will learn to ...". */
  can: string;
  icon: string;
  /** Heading of the stretch of trail the stop belongs to. */
  group: string;
  /** Opening units: the opening's name. */
  opening?: string;
  crowns: number;
  /** Below the level you started at: there to open, not work left undone. */
  optional: boolean;
  open: boolean;
  to: string;
  /** The short test that clears this unit and those before it. */
  check: string;
  /** Set when the unit was begun and not finished. */
  begun?: { done: number; of: number };
  /** A position to picture it with. */
  fen: string;
}

export interface Course { stops: Stop[]; next: Stop | null }

interface Placing { track: Track; section: Section }

/** Sections by level: those named above, then the subjects in turn, so one never follows itself while another is left. */
export function orderSections(tracks: Track[]): Placing[] {
  const rank = (id: string) => (SUBJECTS.includes(id) ? SUBJECTS.indexOf(id) : SUBJECTS.length);
  const sorted = [...tracks].sort((a, b) => rank(a.id) - rank(b.id));
  const levels = [...new Set(sorted.flatMap((t) => t.sections.map((s) => s.level)))].sort((a, b) => a - b);
  const out: Placing[] = [];
  for (const level of levels) {
    const queues = sorted.map((track) => track.sections.filter((s) => s.level === level).map((section) => ({ track, section })));
    for (const id of FIRST[level] ?? []) {
      const queue = queues.find((q) => q.some((x) => x.section.id === id));
      if (queue) out.push(...queue.splice(queue.findIndex((x) => x.section.id === id), 1));
    }
    let from = 0;
    while (queues.some((q) => q.length)) {
      const turn = queues.map((_, i) => (from + i) % queues.length).filter((i) => queues[i]!.length);
      const pick = turn.find((i) => queues[i]![0]!.track.id !== out.at(-1)?.track.id) ?? turn[0]!;
      out.push(queues[pick]!.shift()!);
      from = pick + 1;
    }
  }
  return out;
}

const fenOfUnit = (bites: Track['sections'][number]['units'][number]['bites']) => bites[0]?.fen ?? '';

function openingStops(p: Profile, list: Opening[]): Stop[] {
  const paths = pathOpenings(p, list).map((o) => ({ o, units: unitsOf(o) }));
  const longest = Math.max(0, ...paths.map((x) => x.units.length));
  // The openings take turns: the first unit of each, then the second of each.
  return Array.from({ length: longest }, (_, n) => paths.flatMap(({ o, units }) => {
    const u: Unit | undefined = units[n];
    if (!u) return [];
    return [{
      key: u.key, ref: `${o.id}/${u.n}`, kind: 'opening' as const, title: u.title, can: u.goal, icon: 'opening',
      group: 'Openings', opening: o.name, crowns: crownOf(p, u), optional: false, open: unlocked(p, units, u.n),
      to: `/unit/${o.id}/${u.n}`, check: `/unit/${o.id}/${u.n}/check`, fen: u.moves[u.to - 1]?.after ?? '',
    }];
  })).flat();
}

/**
 * The order depends only on the content, your openings and the level you started at, so it is the same
 * from one day to the next. Progress made anywhere counts.
 */
export function buildCourse(p: Profile, tracks: Track[], list: Opening[] = openings): Course {
  const sections = orderSections(tracks);
  const start = Math.min(startStage(p), Math.max(1, ...sections.map((x) => x.section.level)));
  const lines = openingStops(p, list);
  const stops: Stop[] = [];
  for (const { track, section } of sections) {
    const all = unitsIn(track);
    for (const { unit, n, section: own } of all) {
      if (own !== section) continue;
      const crowns = unitCrowns(p, unit.id);
      stops.push({
        key: `t:${unit.id}`, ref: unit.id, kind: 'unit', title: unit.title, can: unit.can, icon: trackIcon(track.id),
        group: section.title, crowns, optional: section.level < start && !crowns, open: openIn(p, track, n),
        to: `/drill/${unit.id}`, check: `/drill/${unit.id}/check`, fen: fenOfUnit(unit.bites),
      });
    }
    if (section.level >= start) stops.push(...lines.splice(0, OPENINGS_PER_SECTION));
  }
  stops.push(...lines);
  // A unit begun and not finished comes first, the one worked on last before any other.
  let latest: { stop: Stop; t: number } | null = null;
  for (const stop of stops) {
    const at = placeOf(p, stop.key);
    if (!at) continue;
    stop.begun = { done: at.done, of: at.of };
    stop.open = true;
    if (!latest || at.t > latest.t) latest = { stop, t: at.t };
  }
  const next = latest?.stop ?? stops.find((s) => !s.crowns && !s.optional) ?? stops.find((s) => !s.crowns) ?? null;
  if (next) next.open = true;
  return { stops, next };
}
