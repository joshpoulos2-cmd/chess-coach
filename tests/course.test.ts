import { describe, expect, it } from 'vitest';
import plan from '../content/course.mjs';
import { buildCourse, clearedBy, nextIn } from '../src/core/course';
import { buildPlan, topUpPlan } from '../src/core/daily';
import { backupCardDue, backupDue, firstUndone, homeCards, unreviewedLast } from '../src/core/home';
import { pathOpenings, unitsOf } from '../src/core/path';
import { recordTrackUnit } from '../src/core/trackRecord';
import { dayKey } from '../src/core/stats';
import { emptyData, memoryBackend, Store } from '../src/core/store';
import { crownKey, loadTracks, unitCrowns, unitsIn, type Track } from '../src/core/tracks';
import type { AppData, Game } from '../src/core/types';

const FEN = '4k3/8/8/8/8/8/8/4K2R w K - 0 1';
const track = (id: string, ids: string[], levels: number[]): Track => ({
  id, name: id, blurb: '',
  sections: ids.map((sid, i) => ({
    id: sid, title: sid, level: levels[i]!,
    units: [1, 2].map((n) => ({ id: `${sid}-${n}`, title: `${sid} ${n}`, can: 'do it', bites: [{ k: 'show', fen: FEN, text: 't' }] })),
  })),
});
const TRACKS = [track('tactics', ['pin', 'fork', 'spare'], [1, 1, 2]), track('endgames', ['mate'], [1])];
const PLAN = [
  { title: 'One', chapters: [{ title: 'Forks', say: 'Two targets.', section: 'fork' }, { opening: true }, { title: 'Gone', section: 'gone' }, { title: 'Mates', units: ['mate-2', 'nothing', 'mate-1'] }] },
  { title: 'Two', chapters: [{ title: 'Pins', section: 'pin' }, { opening: true }] },
];
const data = (): AppData => {
  const d = emptyData();
  d.profile.onboarded = true;
  return d;
};
const openingUnits = (d: AppData) => pathOpenings(d.profile).reduce((n, o) => n + unitsOf(o).length, 0);
const pass = (d: AppData, ref: string) => { d.profile.units = { ...d.profile.units, [`t:${ref}`]: { c: 1, t: 1 } }; };
const passKey = (d: AppData, key: string) => { d.profile.units = { ...d.profile.units, [key]: { c: 1, t: 1 } }; };
const build = (d: AppData) => buildCourse(d.profile, TRACKS, undefined, PLAN);
const keys = (d: AppData) => build(d).stops.map((s) => s.key);
const unitRefs = (d: AppData) => build(d).stops.filter((s) => s.kind === 'unit').map((s) => s.ref);
const words = (s: string) => s.split(/\s+/).filter(Boolean).length;

describe('the order of the course', () => {
  it('offers the same next lesson in the library as the course does, whatever your rating', async () => {
    const all = await loadTracks();
    for (const elo of [800, 1000, 1900]) {
      const d = data();
      d.profile.elo = { puzzle: elo, play: elo };
      const track = all.find((t) => unitsIn(t).some((u) => u.unit.id === 'tactics-free-take'))!;
      expect(nextIn(d.profile, track)!.unit.id).toBe(buildCourse(d.profile, all).next!.ref);
      d.profile.units = Object.fromEntries(unitsIn(track).map((u) => [crownKey(u.unit.id), { c: 1, t: 1 }]));
      expect(nextIn(d.profile, track)).toBeNull();
    }
  });

  it('never leaves a line of an opening half taught at the end of a chapter', async () => {
    const all = await loadTracks();
    for (const ids of [[], ['london', 'caro', 'kid'], ['ruy', 'french', 'slav'], ['vienna', 'scandi', 'nimzo']]) {
      const d = data();
      d.profile.repertoire = ids;
      const { stops } = buildCourse(d.profile, all);
      const lineOf = (key: string) => key.split(':').slice(0, 2).join(':');
      const lessons = stops.filter((s) => s.kind === 'opening');
      const where = new Map<string, Set<string>>();
      for (const s of lessons) where.set(lineOf(s.key), (where.get(lineOf(s.key)) ?? new Set()).add(`${s.part.n}/${s.chapter.n}`));
      expect(lessons.length).toBeGreaterThan(10);
      expect([...where].filter(([, places]) => places.size > 1).map(([line]) => line)).toEqual([]);
    }
  });

  it('follows the plan, skips what is missing and ends with what the plan leaves out', () => {
    expect(unitRefs(data())).toEqual(['fork-1', 'fork-2', 'mate-2', 'mate-1', 'pin-1', 'pin-2', 'spare-1', 'spare-2']);
    const { stops } = build(data());
    expect(stops[0]).toMatchObject({ group: 'Forks', part: { n: 1, title: 'One' }, chapter: { n: 1, of: 3, say: 'Two targets.' }, lesson: { n: 1, of: 2 } });
    expect(stops.filter((x) => x.kind !== 'opening').at(-1)).toMatchObject({ ref: 'spare-2', group: 'spare', part: { n: 2 } });
    expect(stops.some((s) => s.group === 'Gone')).toBe(false);
  });

  it('gives the openings about three lessons at a time, in turn, then puts the rest in the last part', () => {
    const d = data();
    const { stops } = build(d);
    const lines = stops.filter((s) => s.kind === 'opening');
    expect(lines).toHaveLength(openingUnits(d));
    expect(new Set(stops.map((s) => s.key)).size).toBe(stops.length);
    const titles = [...new Set(lines.map((s) => s.group))];
    expect(titles[0]).toBe('Italian Game as White');
    expect(titles[1]).toMatch(/ against e4$/);
    expect(titles).toContain('Italian Game, part 2');
    expect(lines.filter((s) => s.group === titles[0])).toHaveLength(3);
  });

  it('never changes with your rating, your starting level or the lessons you pass', () => {
    const d = data();
    const before = keys(d);
    d.profile.elo = { puzzle: 2000, play: 500 };
    d.profile.roadmapStart = 4;
    pass(d, 'pin-2');
    passKey(d, before[3]!);
    expect(keys(d)).toEqual(before);
  });

  it('takes the first lesson not passed as next, and only moves forward', () => {
    const d = data();
    d.profile.roadmapStart = 3;
    const order = keys(d);
    let at = 0;
    // Pass lessons out of order: next never goes back.
    for (const key of [order[2]!, order[0]!, order[1]!, ...order.slice(3)]) {
      passKey(d, key);
      const next = build(d).next;
      if (!next) break;
      expect(next.key).toBe(order.find((k) => !d.profile.units![k]));
      expect(order.indexOf(next.key)).toBeGreaterThanOrEqual(at);
      at = order.indexOf(next.key);
    }
    expect(build(d).next).toBeNull();
  });

  it('works with one track, and with none', () => {
    const d = data();
    expect(buildCourse(d.profile, [track('middlegame', ['x'], [3])]).stops.some((s) => s.ref === 'x-1')).toBe(true);
    const none = buildCourse(d.profile, []);
    expect(none.stops.filter((s) => s.kind === 'opening')).toHaveLength(openingUnits(d));
    expect(none.next!.kind).toBe('opening');
  });
});

describe('the course as written', () => {
  const learners = { 'a new player': [] as string[], 'london, caro and kid': ['london', 'caro', 'kid'] };

  it.each(Object.entries(learners))('has every track unit exactly once and no chapter longer than six, for %s', async (_, repertoire) => {
    const tracks = await loadTracks();
    const d = data();
    d.profile.repertoire = repertoire;
    const { stops } = buildCourse(d.profile, tracks);
    const all = tracks.flatMap((t) => unitsIn(t).map((u) => u.unit.id)).sort();
    expect(stops.filter((s) => s.kind === 'unit').map((s) => s.ref).sort()).toEqual(all);
    expect(new Set(stops.map((s) => s.key)).size).toBe(stops.length);
    expect(Math.max(...stops.map((s) => s.lesson.of))).toBeLessThanOrEqual(6);
  });

  it('has at most twenty words in every word of the teacher', async () => {
    const { stops } = buildCourse(data().profile, await loadTracks());
    for (const say of [...plan.flatMap((p) => p.chapters.map((c) => c.say ?? '')), ...stops.map((s) => s.chapter.say)])
      expect(words(say), say).toBeLessThanOrEqual(20);
  });

  it('puts the middlegames of your openings early and the others last', async () => {
    const d = data();
    d.profile.repertoire = ['london', 'caro', 'kid'];
    const { stops } = buildCourse(d.profile, await loadTracks());
    const chapter = (ref: string) => stops.find((s) => s.ref === ref)!.group;
    expect(chapter('middlegame-london')).toBe('Plans in your openings');
    expect(chapter('middlegame-ital-d5')).toContain('Other openings you will meet');
  });
});

describe('an old profile', () => {
  it('with scattered crowns and three lessons left halfway gets the first unpassed one next and the latest beside it', async () => {
    const tracks = await loadTracks();
    const d = data();
    const order = buildCourse(d.profile, tracks).stops.map((s) => s.key);
    for (const i of [0, 1, 4, 20, 57]) passKey(d, order[i]!);
    const left = (t: number) => ({ t, mode: 'learn' as const, seed: 1, print: 1, of: 8, done: [], missed: [], at: { again: [], index: 3, cleared: 3, tally: { asked: 0, right: 0, run: 0, combo: 0, ms: 0, moves: 0 }, counted: '', slips: 0, misses: 0, sub: 0 } });
    d.profile.begun = { [order[30]!]: left(10), [order[9]!]: left(30), [order[70]!]: left(20) } as AppData['profile']['begun'];
    const { next, also } = buildCourse(d.profile, tracks);
    expect([next!.key, also!.key]).toEqual([order[2], order[9]]);
  });
});

describe('a passed test', () => {
  it('never clears a lesson that comes later in the course', async () => {
    const tracks = await loadTracks();
    const d = data();
    const order = buildCourse(d.profile, tracks).stops.map((s) => s.ref);
    let shorter = 0;
    for (const t of tracks) for (const { unit, n } of unitsIn(t)) {
      const cleared = clearedBy(d.profile, t, n).map((u) => u.unit.id);
      expect(cleared.at(-1)).toBe(unit.id);
      for (const id of cleared) expect(order.indexOf(id)).toBeLessThanOrEqual(order.indexOf(unit.id));
      if (cleared.length < n + 1) shorter++;
    }
    expect(shorter).toBeGreaterThan(0);
  });

  it('gives crowns only to what it clears', async () => {
    const tracks = await loadTracks();
    const d = data();
    const [t, n] = tracks.flatMap((x) => unitsIn(x).map((u) => [x, u.n] as const)).find(([x, i]) => clearedBy(d.profile, x, i).length < i + 1)!;
    const want = clearedBy(d.profile, t, n).map((u) => u.unit.id);
    const store = new Store(memoryBackend());
    await store.init();
    await store.replace(d);
    await recordTrackUnit(store, t, n, 'check', { asked: 6, right: 6 });
    expect(unitsIn(t).filter((u) => unitCrowns(store.data.profile, u.unit.id)).map((u) => u.unit.id)).toEqual(want);
  });
});

describe('Home', () => {
  const game = (id: string, t: number, reviewed: boolean): Game => ({
    id, t, source: 'bot', white: 'You', black: 'Ravi', result: '1-0', userColor: 'white', startFen: FEN, moves: ['e1e2', 'e8e7'],
    ...(reviewed ? { review: { evals: [], moves: [], accuracy: { white: 90, black: 80 } } } : {}),
  });
  const ids = (d: AppData) => homeCards(d).cards.map((c) => c.id);

  it('shows the lesson, puzzles, play and the daily puzzle to a new player', () => {
    const d = data();
    d.profile.plan = buildPlan(d);
    expect(ids(d)).toEqual(['lesson', 'puzzles', 'play', 'daily']);
    expect(homeCards(d)).toMatchObject({ done: 0, total: 4 });
    expect(firstUndone(d)!.id).toBe('lesson');
  });

  it('moves on as things are done, then has nothing left', () => {
    const d = data();
    d.profile.plan = buildPlan(d);
    const steps = d.profile.plan.steps;
    steps.find((s) => s.kind === 'opening' || s.kind === 'unit')!.done = 1;
    expect(firstUndone(d)!.id).toBe('puzzles');
    for (const s of steps) s.done = s.target;
    // The daily puzzle is one of the cards, so it is counted and is what comes next.
    expect(firstUndone(d)!.id).toBe('daily');
    expect(homeCards(d)).toMatchObject({ done: 3, total: 4 });
    d.profile.daily = { date: dayKey(), done: true } as AppData['profile']['daily'];
    expect(firstUndone(d)).toBeNull();
    expect(homeCards(d)).toMatchObject({ done: 4, total: 4 });
  });

  it('never has more than five cards, with a game to resume first', () => {
    const d = data();
    d.games = { a: game('a', 2, false) };
    d.current = { id: 'c', startedAt: 1, userColor: 'white', botElo: 900, coach: false, rated: true, startFen: FEN, moves: [] };
    d.profile.plan = buildPlan(d);
    expect(ids(d)).toEqual(['resume', 'lesson', 'puzzles', 'play', 'daily']);
    expect(firstUndone(d)!.id).toBe('resume');
    d.current = null;
    expect(ids(d)).toEqual(['lesson', 'puzzles', 'play', 'last', 'daily']);
  });

  it('asks you to review only your newest game', () => {
    expect(unreviewedLast({ a: game('a', 1, false), b: game('b', 2, true) })).toBeNull();
    expect(unreviewedLast({ a: game('a', 2, false), b: game('b', 1, true) })!.id).toBe('a');
  });

  it('shows reviews in place of the daily puzzle, and does not wait for ones that have gone', () => {
    const d = data();
    d.profile.plan = { date: dayKey(), minutes: 20, steps: [{ kind: 'review', target: 3, done: 1, title: 't', reason: 'r' }] };
    expect(homeCards(d).cards.at(-1)).toMatchObject({ id: 'reviews', done: true });
    expect(firstUndone(d)!.id).not.toBe('reviews');
  });

  it('keeps a game reviewed today as a ticked card, so the count does not drop it', () => {
    const d = data();
    d.profile.plan = buildPlan(d);
    d.games = { a: game('a', Date.now(), true) };
    expect(homeCards(d).cards.find((c) => c.id === 'last')).toMatchObject({ done: true });
    expect(homeCards(d)).toMatchObject({ done: 1, total: 5 });
    d.games = { a: game('a', 1, true) };
    expect(ids(d)).not.toContain('last');
  });

  it('points an unfinished plan at the new next lesson', () => {
    const d = data();
    d.profile.plan = buildPlan(d);
    const step = d.profile.plan.steps.find((s) => s.kind === 'opening' || s.kind === 'unit')!;
    d.profile.plan.steps = d.profile.plan.steps.map((s) => (s === step ? { ...s, ref: 'gone' } : s));
    const fixed = topUpPlan(d)!;
    expect(fixed.steps.map((s) => s.ref)).toContain(step.ref);
    d.profile.plan = fixed;
    expect(topUpPlan(d)).toBeNull();
  });

  it('flags a backup only when there is progress to lose', () => {
    const d = data();
    d.profile.created = 0;
    expect(backupDue(d)).toBe(false);
    d.log = Array.from({ length: 20 }, (_, i) => ({ id: `${i}`, t: 1, k: 'play' as const, elo: 800, opp: 800, score: 1 }));
    expect(backupDue(d)).toBe(true);
    d.profile.lastBackup = Date.now();
    expect(backupDue(d)).toBe(false);
  });

  it('asks for a copy three days after starting, then a week after the last one, and can be put off', () => {
    const d = data(), day = 86_400_000;
    d.log = Array.from({ length: 20 }, (_, i) => ({ id: `${i}`, t: 1, k: 'play' as const, elo: 800, opp: 800, score: 1 }));
    d.profile.created = 0;
    expect([backupDue(d, 3 * day), backupDue(d, 3 * day + 1)]).toEqual([false, true]);
    d.profile.lastBackup = 10 * day;
    expect([backupDue(d, 17 * day), backupDue(d, 17 * day + 1)]).toEqual([false, true]);
    d.profile.backupLater = 21 * day;
    expect([backupCardDue(d, 20 * day), backupCardDue(d, 21 * day)]).toEqual([false, true]);
  });
});

