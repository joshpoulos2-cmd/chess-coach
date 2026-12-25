import { describe, expect, it } from 'vitest';
import { buildCourse, orderSections } from '../src/core/course';
import { buildPlan, topUpPlan } from '../src/core/daily';
import { backupDue, firstUndone, homeCards, unreviewedLast } from '../src/core/home';
import { pathOpenings, unitsOf } from '../src/core/path';
import { dayKey } from '../src/core/stats';
import { defaultProfile, emptyData } from '../src/core/store';
import { levelFor } from '../src/core/elo';
import { loadTracks, type Track } from '../src/core/tracks';
import type { AppData, Game } from '../src/core/types';

const FEN = '4k3/8/8/8/8/8/8/4K2R w K - 0 1';
const track = (id: string, levels: number[]): Track => ({
  id, name: id, blurb: '',
  sections: levels.map((level, i) => ({
    id: `s${i}`, title: `${id} ${i}`, level,
    units: [1, 2].map((n) => ({ id: `${id}-${i}-${n}`, title: `${id} ${i}.${n}`, can: 'do it', bites: [{ k: 'show', fen: FEN, text: 't' }] })),
  })),
});
const TRACKS = [track('strategy', [1, 2]), track('tactics', [1, 1, 2, 2]), track('endgames', [1, 2]), track('middlegame', [1])];
const data = (start = 1): AppData => {
  const d = emptyData();
  d.profile.onboarded = true;
  d.profile.roadmapStart = start;
  return d;
};
const openingStops = (d: AppData) => pathOpenings(d.profile).reduce((n, o) => n + unitsOf(o).length, 0);
const pass = (d: AppData, ref: string) => { d.profile.units = { ...d.profile.units, [`t:${ref}`]: { c: 1, t: 1 } }; };

describe('the order of the course', () => {
  const sections = orderSections(TRACKS);

  it('goes by level and takes the subjects in turn', () => {
    expect(sections.map((x) => x.section.level)).toEqual([1, 1, 1, 1, 1, 2, 2, 2, 2]);
    expect(sections.slice(0, 5).map((x) => x.track.id)).toEqual(['tactics', 'endgames', 'middlegame', 'strategy', 'tactics']);
  });

  it('never puts one subject twice in a row while another is left', () => {
    sections.forEach((x, i) => {
      const prev = sections[i - 1];
      const others = sections.slice(i).filter((y) => y.section.level === x.section.level && y.track.id !== prev?.track.id);
      if (prev && others.length) expect(x.track.id).not.toBe(prev.track.id);
    });
  });

  it('puts two opening units after every section, and every unit in once', () => {
    const d = data();
    const { stops } = buildCourse(d.profile, TRACKS);
    expect(stops.slice(0, 5).map((s) => s.kind)).toEqual(['unit', 'unit', 'opening', 'opening', 'unit']);
    expect(stops).toHaveLength(18 + openingStops(d));
    expect(new Set(stops.map((s) => s.key)).size).toBe(stops.length);
  });

  it('is the same whatever your rating does and however far you get', () => {
    const d = data();
    const before = buildCourse(d.profile, TRACKS).stops.map((s) => s.key);
    d.profile.elo.puzzle = 2000;
    pass(d, 'endgames-0-1');
    expect(buildCourse(d.profile, TRACKS).stops.map((s) => s.key)).toEqual(before);
  });

  it('works with one track, and with none', () => {
    const d = data(2);
    expect(buildCourse(d.profile, [track('middlegame', [2, 3])]).next!.ref).toBe('middlegame-0-1');
    const none = buildCourse(d.profile, []);
    expect(none.stops).toHaveLength(openingStops(d));
    expect(none.next!.kind).toBe('opening');
  });
});

describe('the next lesson', () => {
  it('starts at your level and leaves easier units optional', () => {
    const d = data(2);
    const { stops, next } = buildCourse(d.profile, TRACKS);
    // Level one ended on tactics, so another subject opens level two.
    expect(next!.ref).toBe('endgames-1-1');
    expect(next!.open).toBe(true);
    expect(stops.filter((s) => s.optional)).toHaveLength(10);
    // No openings are tucked in among the optional units.
    expect(stops.slice(0, stops.indexOf(next!)).every((s) => s.kind === 'unit')).toBe(true);
  });

  it('counts progress made anywhere and moves to the one after', () => {
    const d = data(2);
    pass(d, 'endgames-1-1');
    expect(buildCourse(d.profile, TRACKS).next!.ref).toBe('endgames-1-2');
  });

  it('starts at the hardest level there is if you are past it', () => {
    expect(buildCourse(data(5).profile, TRACKS).next!.ref).toBe('endgames-1-1');
  });

  it('falls back to the optional units, then to nothing', () => {
    const d = data(2);
    d.profile.repertoire = [];
    for (const s of buildCourse(d.profile, TRACKS).stops) {
      if (s.optional) continue;
      if (s.kind === 'unit') pass(d, s.ref);
      else d.profile.units = { ...d.profile.units, [s.key]: { c: 1, t: 1 } };
    }
    expect(buildCourse(d.profile, TRACKS).next!.ref).toBe('tactics-0-1');
    for (const s of buildCourse(d.profile, TRACKS).stops) if (s.optional) pass(d, s.ref);
    expect(buildCourse(d.profile, TRACKS).next).toBeNull();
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
});

describe('what a new player is offered first', () => {
  const firstEight = async (elo: number) => {
    const tracks = await loadTracks();
    const p = defaultProfile();
    p.elo = { puzzle: elo, play: elo };
    p.roadmapStart = levelFor(elo);
    return Array.from({ length: 8 }, () => {
      const next = buildCourse(p, tracks).next!;
      p.units = { ...p.units, [next.key]: { c: 1, t: 1 } };
      return next;
    });
  };
  it('has nothing with a long play-out, and nothing rare, at any starting level', async () => {
    const tracks = await loadTracks();
    const long = new Set(tracks.flatMap((t) => t.sections.flatMap((s) => s.units))
      .filter((u) => u.bites.some((b) => b.k === 'play')).map((u) => u.id));
    for (const elo of [600, 800, 1000, 1200, 1400]) {
      const first = await firstEight(elo);
      expect(first.filter((s) => long.has(s.ref)).map((s) => s.title), String(elo)).toEqual([]);
    }
  });
  it('opens with free pieces for a beginner and pins around 1000', async () => {
    expect((await firstEight(600))[0]!.title).toBe('Take the free piece');
    expect((await firstEight(1000))[0]!.title).toBe('Pins against the king');
    expect((await firstEight(1200))[0]!.title).toBe('Take the defender');
  });
});
