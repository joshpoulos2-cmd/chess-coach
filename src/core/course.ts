// The whole course as one trail: every track unit and the units of your openings, in the order of course.mjs.
import openings, { type Opening } from '#openings';
import course, { type PlanChapter, type PlanPart } from '../../content/course.mjs';
import { placeOf } from './begun';
import { pausedAt } from './paused';
import { START_FEN } from './chess';
import { crownOf, pathOpenings, unitsOf, type Unit } from './path';
import { openingVs } from './repertoire';
import { trackIcon, unitCrowns, unitsIn, type Placed, type Track } from './tracks';
import type { Profile } from './types';

/** A chapter longer than this is cut in parts. */
const LONGEST = 6;
/** Lessons of one opening taken together, at least: a line begun is taught to its end. */
const BITE = 3;
/** The lesson on each opening's middlegame, after "middlegame-". */
const PLANS: Record<string, string[]> = {
  italian: ['ital-centre', 'ital-knight', 'ital-d5'], e5: ['e5-black'], qgd: ['qgd'], london: ['london'],
  caro: ['caro'], french: ['french'], sicilian: ['sicilian'], kid: ['kid'],
};

export interface Stop {
  key: string;
  /** The unit id of a track, or the opening's unit number. */
  ref: string;
  kind: 'unit' | 'opening' | 'test' | 'game';
  title: string;
  /** Completes "you will learn to ...". */
  can: string;
  icon: string;
  /** Heading of the stretch of trail the stop belongs to: the chapter's title. */
  group: string;
  /** `to` is the rating the step leads up to and `from` where it starts; `goal` what you can do after it. */
  part: { n: number; title: string; to?: number; from?: number; goal?: string };
  /** `n` and `of` count within the part. */
  chapter: { n: number; of: number; title: string; say: string };
  lesson: { n: number; of: number };
  /** Opening units: the opening's name. */
  opening?: string;
  crowns: number;
  to: string;
  /** The short test that clears this unit and those before it. */
  check: string;
  /** Set when the unit was begun and not finished. */
  begun?: { done: number; of: number };
  /** A position to picture it with. */
  fen: string;
}

/** `next` is the first lesson not passed; `also` is another left halfway, the latest. */
export interface Course { stops: Stop[]; next: Stop | null; also: Stop | null }

type Lesson = Omit<Stop, 'group' | 'part' | 'chapter' | 'lesson' | 'begun'>;
interface Chapter { title: string; say: string; lessons: Lesson[]; opening?: boolean }

/** A test is kept here while it is under way. */
export const testKey = (to: number) => `step:${to}`;
export const TEST_COUNT = 12;

/** "an 1100 bot", "a 1200 bot": as the number is said. */
export const aRating = (to: number) => `${/^(8|11|18)/.test(String(to)) ? 'an' : 'a'} ${to}`;

/** The last chapter of a step: its test and its game. */
function checkChapter(p: Profile, to: number): Chapter {
  const at = p.steps?.[to];
  const stop = (kind: 'test' | 'game', title: string, can: string, done: boolean): Lesson => ({
    key: `s:${to}:${kind}`, ref: String(to), kind, title, can, icon: kind === 'test' ? 'flag' : 'play',
    crowns: done ? 1 : 0, to: `/step/${to}/${kind}`, check: `/step/${to}/${kind}`, fen: START_FEN,
  });
  return {
    title: `The ${to} check`, say: 'Twelve positions and one game. They show whether this step has stuck.',
    lessons: [
      stop('test', `The ${to} test`, 'show that this step has stuck', !!at?.passed),
      stop('game', `Beat ${aRating(to)} bot`, 'use it in a real game', !!at?.game),
    ],
  };
}

const fenOfUnit = (bites: Track['sections'][number]['units'][number]['bites']) => bites[0]?.fen ?? '';

/** The next few lessons of an opening from `at` on, without leaving a line half taught. */
function nextLines(units: Unit[], at: number): Unit[] {
  let end = Math.min(at + BITE, units.length);
  while (end < units.length && units[end]!.line === units[end - 1]!.line && end - at < LONGEST) end++;
  return units.slice(at, end);
}

/** What a first chapter is called and what it is for: which colour you have, and what it answers. */
function firstMoves(o: Opening) {
  if (o.side === 'white') return { title: `${o.name} as White`, say: 'The same first moves every game, so you start from a position you know.' };
  const vs = openingVs(o);
  return vs === 'other'
    ? { title: `${o.name} against other moves`, say: 'Your answer to the quieter first moves, so the opening never catches you out.' }
    : { title: `${o.name} against ${vs}`, say: `Your answer when White starts with ${vs}, so the opening never catches you out.` };
}

/** Gives out the lessons of your openings, a few at a time, the openings taking turns. */
function openingChapters(p: Profile, mine: Opening[]): () => Chapter | null {
  const paths = mine.map((o) => ({ o, units: unitsOf(o), at: 0, taken: 0 }));
  let turn = 0;
  return () => {
    for (let i = 0; i < paths.length; i++) {
      const path = paths[(turn + i) % paths.length]!;
      const { o } = path;
      const units = nextLines(path.units, path.at);
      if (!units.length) continue;
      turn = (turn + i + 1) % paths.length;
      path.at += units.length;
      const words = path.taken++ ? { title: `${o.name}, part ${path.taken}`, say: 'More of your opening: the replies you will meet next.' } : firstMoves(o);
      return {
        opening: true, ...words,
        lessons: units.map((u) => ({
          key: u.key, ref: `${o.id}/${u.n}`, kind: 'opening', title: u.title, can: u.goal, icon: 'opening',
          opening: o.name, crowns: crownOf(p, u), to: `/unit/${o.id}/${u.n}`, check: `/unit/${o.id}/${u.n}/check`,
          fen: u.moves[u.to - 1]?.after ?? '',
        })),
      };
    }
    return null;
  };
}

function cut(c: Chapter): Chapter[] {
  const pieces = Math.ceil(c.lessons.length / LONGEST);
  const size = Math.ceil(c.lessons.length / pieces);
  return Array.from({ length: pieces }, (_, i) => ({
    ...c, title: i ? `${c.title}, part ${i + 1}` : c.title, lessons: c.lessons.slice(i * size, (i + 1) * size),
  }));
}

/** The plan filled in with lessons. Each unit is used once; those the plan leaves out end the last part. */
function chaptersOf(p: Profile, tracks: Track[], list: Opening[], plan: PlanPart[]) {
  const all = tracks.flatMap((track) => unitsIn(track).map((at) => ({ ...at, track })));
  const byId = new Map(all.map((x) => [x.unit.id, x]));
  const used = new Set<string>();
  const take = (found: typeof all): Lesson[] => found.filter((x) => !used.has(x.unit.id)).map(({ unit, track }) => {
    used.add(unit.id);
    return {
      key: `t:${unit.id}`, ref: unit.id, kind: 'unit', title: unit.title, can: unit.can, icon: trackIcon(track.id),
      crowns: unitCrowns(p, unit.id), to: `/drill/${unit.id}`, check: `/drill/${unit.id}/check`, fen: fenOfUnit(unit.bites),
    };
  });
  const mine = pathOpenings(p, list);
  const yours = new Set(mine.flatMap((o) => (PLANS[o.id] ?? []).map((x) => `middlegame-${x}`)));
  const opening = openingChapters(p, mine);
  const lessonsOf = (c: PlanChapter) => take(
    c.units ? c.units.flatMap((id) => byId.get(id) ?? [])
      : all.filter((x) => (c.plans
        ? x.section.id === 'middlegame-plans' && yours.has(x.unit.id) === (c.plans === 'yours')
        : x.section.id === c.section)),
  );
  const parts = plan.map((part, i) => ({
    title: part.title, to: part.to, from: plan[i - 1]?.to, goal: part.goal,
    chapters: part.chapters.flatMap((c): Chapter[] => {
      if (c.opening) return [opening()].flatMap((x) => x ?? []);
      const lessons = lessonsOf(c);
      return lessons.length ? cut({ title: c.title!, say: c.say ?? '', lessons }) : [];
    }),
  }));

  const last = parts.at(-1);
  if (!last) return parts;
  const sections = [...new Set(all.filter((x) => !used.has(x.unit.id)).map((x) => x.section))].sort((a, b) => a.level - b.level);
  // Taken before the openings left over are placed, so that the plan's own lessons are all spoken for.
  const rest = sections.flatMap((section) => cut({ title: section.title, say: '', lessons: take(all.filter((x) => x.section === section)) }));
  last.chapters.push(...rest);
  // Opening lessons the plan had no room for go between the chapters from the middle of the course on,
  // evenly, and never two in a row.
  const over: Chapter[] = [];
  for (let c = opening(); c; c = opening()) over.push(c);
  const gaps = parts.slice(Math.floor(parts.length / 2)).flatMap((part) => part.chapters.slice(0, -1)
    .flatMap((c, i) => (c.opening || part.chapters[i + 1]!.opening ? [] : [{ part, after: c }])));
  const placed = Math.min(over.length, gaps.length);
  for (let k = 0; k < placed; k++) {
    const { part, after } = gaps[Math.floor(((k + 0.5) * gaps.length) / placed)]!;
    part.chapters.splice(part.chapters.indexOf(after) + 1, 0, over[k]!);
  }
  last.chapters.push(...over.slice(placed));
  return parts;
}

/** The order depends only on the content and your openings, so it is the same from one day to the next. */
export function buildCourse(p: Profile, tracks: Track[], list: Opening[] = openings, plan: PlanPart[] = course): Course {
  const parts = chaptersOf(p, tracks, list, plan).filter((part) => part.chapters.length);
  // A step with no lessons yet has nothing to check.
  for (const part of parts) if (part.to) part.chapters.push(checkChapter(p, part.to));
  const stops: Stop[] = parts.flatMap((part, i) => part.chapters.flatMap((c, n) => c.lessons.map((lesson, k) => ({
      ...lesson, group: c.title, part: { n: i + 1, title: part.title, to: part.to, from: part.from, goal: part.goal },
      chapter: { n: n + 1, of: part.chapters.length, title: c.title, say: c.say },
      lesson: { n: k + 1, of: c.lessons.length },
    }))));
  // A test or game put off stays on the trail and is passed over.
  const next = stops.find((s) => !s.crowns && !((s.kind === 'test' || s.kind === 'game') && p.steps?.[s.ref]?.later)) ?? null;
  let also: { stop: Stop; t: number } | null = null;
  for (const stop of stops) {
    const test = stop.kind === 'test' ? pausedAt(p, testKey(Number(stop.ref))) : undefined;
    const at = test ? (test.n ? { done: test.n, of: TEST_COUNT, t: test.t } : null) : placeOf(p, stop.key);
    if (!at) continue;
    stop.begun = { done: at.done, of: at.of };
    if (stop !== next && (!also || at.t > also.t)) also = { stop, t: at.t };
  }
  return { stops, next, also: also?.stop ?? null };
}

/** The next unit of one track: the first not passed, in the order of the course. */
export function nextIn(p: Profile, track: Track): Placed | null {
  const next = buildCourse(p, [track]).stops.find((s) => s.kind === 'unit' && !s.crowns);
  return unitsIn(track).find((u) => u.unit.id === next?.ref) ?? null;
}

/**
 * The units of a track that a passed test on unit `n` clears: it and those before it in the track,
 * as far as they also come no later in the course.
 */
export function clearedBy(p: Profile, track: Track, n: number): Placed[] {
  const place = new Map(buildCourse(p, [track]).stops.map((s, i) => [s.ref, i]));
  const all = unitsIn(track);
  const here = place.get(all[n]!.unit.id)!;
  return all.slice(0, n + 1).filter((u) => place.get(u.unit.id)! <= here);
}

const isLesson = (s: Stop) => s.kind === 'unit' || s.kind === 'opening';

/** The lesson before `key` on the trail, tests and games passed over. With no key, the last lesson of all. */
export function prevLesson(stops: Stop[], key: string | null): Stop | null {
  const end = key === null ? stops.length : stops.findIndex((s) => s.key === key);
  return end < 0 ? null : stops.slice(0, end).reverse().find(isLesson) ?? null;
}

/** Where to go to do a lesson again: one passed starts over with its explanations, any other carries on as it is. */
export const redo = (s: Pick<Stop, 'to' | 'crowns' | 'begun'>) => (s.begun || !s.crowns ? s.to : `${s.to}/again`);
