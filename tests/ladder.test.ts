import { describe, expect, it } from 'vitest';
import plan from '../content/course.mjs';
import unclear from '../content/unclear.mjs';
import { buildCourse, testKey } from '../src/core/course';
import { buildPlan, stepRoute, topUpPlan } from '../src/core/daily';
import { exportJson, readBackup } from '../src/core/backup';
import {
  buildTest, clearEarlier, earlierOpen, finishTest, lessonAsk, pickPuzzles, pickPositions, PUZZLE_TARGET, putOff, readItem,
  STEP_THEMES, stepBot, stepsOf,
} from '../src/core/ladder';
import { pause, pausedAt } from '../src/core/paused';
import { recordGame } from '../src/core/record';
import { emptyData, memoryBackend, Store } from '../src/core/store';
import { findUnit, loadTracks, type Track } from '../src/core/tracks';
import type { AppData, Game, Puzzle } from '../src/core/types';
import { START_FEN } from '../src/core/chess';

const FEN = '4k3/8/8/8/8/8/8/4K2R w K - 0 1';
const track = (id: string, ids: string[], units = 2): Track => ({
  id, name: id, blurb: '',
  sections: ids.map((sid) => ({
    id: sid, title: sid, level: 1,
    units: Array.from({ length: units }, (_, n) => ({
      id: `${sid}-${n + 1}`, title: `${sid} ${n + 1}`, can: 'do it',
      bites: [
        { k: 'show' as const, fen: FEN, text: 't' },
        { k: 'move' as const, fen: FEN, ask: 'Check them.', best: ['h1h8'], why: 'Check.' },
        { k: 'line' as const, fen: FEN, ask: 'Play the line.', moves: [{ u: 'h1h7', why: 'Seventh rank.' }] },
      ],
    })),
  })),
});
const TRACKS = [track('tactics', ['a', 'b', 'c', 'd'], 4)];
const PLAN = [
  { title: 'One', to: 900, goal: 'Start.', chapters: [{ title: 'A', section: 'a' }, { opening: true }] },
  { title: 'Two', to: 1000, chapters: [{ title: 'B', section: 'b' }, { opening: true }] },
  { title: 'Three', to: 1100, chapters: [{ title: 'C', section: 'c' }, { title: 'C2', units: ['nothing'] }] },
  { title: 'Four', to: 1200, chapters: [{ title: 'D', section: 'd' }] },
];
const data = (): AppData => {
  const d = emptyData();
  d.profile.onboarded = true;
  return d;
};
const open = async (d = data()) => {
  const store = new Store(memoryBackend());
  await store.init();
  await store.replace(d);
  return store;
};
const course = (s: Store | AppData) => buildCourse(('data' in s ? s.data : s).profile, TRACKS, undefined, PLAN);
const passAll = (s: Store, to: number) => {
  for (const x of course(s).stops.filter((x) => x.part.to === to && x.kind !== 'test' && x.kind !== 'game'))
    s.data.profile.units = { ...s.data.profile.units, [x.key]: { c: 1, t: 1 } };
};

describe('opening lessons the plan has no room for', () => {
  it('go between chapters from the middle of the course on, never two in a row, the same every time', async () => {
    const tracks = await loadTracks();
    for (const repertoire of [[], ['london', 'caro', 'kid'], ['ruy', 'french', 'slav']]) {
      const d = data();
      d.profile.repertoire = repertoire;
      // A plan with no places for openings at all, so that every one of them is left over.
      const bare = plan.map((p) => ({ ...p, chapters: p.chapters.filter((c) => !c.opening) }));
      const { stops } = buildCourse(d.profile, tracks, undefined, bare);
      const chapters = stops.filter((s) => s.lesson.n === 1);
      const opening = chapters.map((s) => s.kind === 'opening');
      expect(opening.filter(Boolean).length).toBeGreaterThan(3);
      expect(opening.some((x, i) => x && opening[i + 1])).toBe(false);
      const half = Math.floor(plan.length / 2);
      expect(Math.min(...chapters.filter((s) => s.kind === 'opening').map((s) => s.part.n))).toBeGreaterThan(half);
      expect(new Set(chapters.filter((s) => s.kind === 'opening').map((s) => s.part.n)).size).toBeGreaterThan(1);
      expect(buildCourse(d.profile, tracks, undefined, bare).stops.map((s) => s.key)).toEqual(stops.map((s) => s.key));
    }
  });
});

describe('the stops of a step', () => {
  it('ends every step with its test and its game', () => {
    const { stops } = course(data());
    const first = stops.filter((s) => s.part.n === 1).slice(-2);
    expect(first.map((s) => [s.key, s.to, s.kind, s.chapter.title])).toEqual([
      ['s:900:test', '/step/900/test', 'test', 'The 900 check'], ['s:900:game', '/step/900/game', 'game', 'The 900 check'],
    ]);
    expect(stops.at(-1)!.key).toBe('s:1200:game');
    expect(first[0]!.chapter.n).toBe(first[0]!.chapter.of);
  });

  it('asks for the test after the lessons, and goes past a check that is put off', async () => {
    const s = await open();
    passAll(s, 900);
    expect(course(s).next!.key).toBe('s:900:test');
    await putOff(s, 900);
    expect(course(s).next!.part.n).toBe(2);
    expect(course(s).stops.some((x) => x.key === 's:900:test')).toBe(true);
    expect(stepsOf(s.data.profile, course(s).stops)[0]).toMatchObject({ done: true, gold: false });
  });

  it('shows how far a test under way has got', async () => {
    const s = await open();
    await pause(s, testKey(900), { fen: '', moves: ['L|a-1|1|+', 'L|a-2|1'], n: 1 });
    expect(course(s).stops.find((x) => x.key === 's:900:test')!.begun).toEqual({ done: 1, of: 12 });
  });
});

describe('a passed test', () => {
  it('ticks off the lessons of its step and nothing earlier, and offers the earlier ones', async () => {
    const s = await open();
    await pause(s, testKey(1100), { fen: '', moves: [], n: 0 });
    await finishTest(s, 1100, 9, 12, course(s).stops);
    const { stops, next } = course(s);
    const lessons = stops.filter((x) => x.kind === 'unit' || x.kind === 'opening');
    expect(lessons.filter((x) => x.part.n === 3).every((x) => x.crowns === 1)).toBe(true);
    expect(lessons.filter((x) => x.part.n !== 3).every((x) => !x.crowns)).toBe(true);
    expect(next!.part.n).toBe(1);
    expect(pausedAt(s.data.profile, testKey(1100))).toBeUndefined();
    expect(earlierOpen(stops, 1100).every((x) => x.part.n < 3)).toBe(true);
    expect(earlierOpen(stops, 1100).length).toBeGreaterThan(0);
  });

  it('clears the earlier steps only when asked, and does not send you back for their checks', async () => {
    const s = await open();
    await finishTest(s, 1100, 12, 12, course(s).stops);
    await clearEarlier(s, 1100, course(s).stops);
    expect(earlierOpen(course(s).stops, 1100)).toEqual([]);
    // Their tests and games are put off, so the next thing is not an earlier check.
    expect(course(s).next!.part.n).toBeGreaterThanOrEqual(3);
  });

  it('is never taken away by a later bad try', async () => {
    const s = await open();
    await finishTest(s, 1100, 10, 12, course(s).stops, undefined, 5);
    await finishTest(s, 1100, 3, 12, course(s).stops, undefined, 9);
    expect(s.data.profile.steps![1100]).toEqual({ test: { t: 9, ok: 3, of: 12, tries: 2 }, best: 10, passed: 5 });
  });

  it('that is failed ticks nothing', async () => {
    const s = await open();
    await finishTest(s, 1100, 8, 12, course(s).stops);
    expect(s.data.profile.units).toBeUndefined();
    expect(s.data.profile.steps![1100]!.passed).toBeUndefined();
  });
});

describe('the step game', () => {
  const game = (botElo: number, over: Partial<Game> = {}): Game => ({
    id: `g${botElo}`, t: 7, source: 'bot', white: 'You', black: 'Bot', result: '1-0', userColor: 'white', startFen: START_FEN,
    moves: ['e2e4', 'e7e5'], botElo, rated: true, ...over,
  });
  const done = async (g: Game, before?: (s: Store) => void) => {
    const s = await open();
    before?.(s);
    await recordGame(s, g, null);
    return Object.entries(s.data.profile.steps ?? {}).filter(([, x]) => x.game).map(([to]) => Number(to));
  };

  it('counts a win or a draw against the highest step the bot is strong enough for', async () => {
    await loadTracks();
    expect(await done(game(1100))).toEqual([1100]);
    expect(await done(game(1150, { result: '1/2-1/2' }))).toEqual([1100]);
    expect(await done(game(1050, { userColor: 'black', result: '0-1' }))).toEqual([1000]);
  });

  it('does not count a loss, a helped or set-up game, or too weak a bot', async () => {
    await loadTracks();
    expect(await done(game(1100, { result: '0-1' }))).toEqual([]);
    expect(await done(game(1100, { rated: false }))).toEqual([]);
    expect(await done(game(1100, { startFen: FEN }))).toEqual([]);
    expect(await done(game(1100, { source: 'friend' }))).toEqual([]);
    expect(await done(game(850))).toEqual([]);
  });

  it('covers lower steps already passed, once', async () => {
    await loadTracks();
    const s = await open();
    s.data.profile.steps = { 900: { passed: 1 }, 1000: { game: { t: 1, id: 'old' }, passed: 1 } };
    await recordGame(s, game(2400), null);
    expect(s.data.profile.steps[900]!.game).toEqual({ t: 7, id: 'g2400' });
    expect(s.data.profile.steps[1000]!.game).toEqual({ t: 1, id: 'old' });
    expect(Object.values(s.data.profile.steps).filter((x) => x.game?.id === 'g2400')).toHaveLength(2);
  });

  it('is played against a bot at the step\'s rating or just above', () => {
    for (let to = 900; to <= 2100; to += 100) {
      const bot = stepBot(to);
      expect(bot.elo).toBeGreaterThanOrEqual(to);
      expect(bot.elo).toBeLessThan(to + 100);
    }
  });
});

describe('the twelve questions', () => {
  const lessons = (s: AppData, to: number) => stepsOf(s.profile, course(s).stops).find((x) => x.to === to)!.lessons;
  const pool: Puzzle[] = Array.from({ length: 60 }, (_, i) => ({
    id: `p${i}`, fen: FEN, moves: ['e1d1', 'e8d8'], rating: 1160 + (i % 12) * 10 - 50, themes: [STEP_THEMES[900]![i % 3]!],
  }));

  it('takes six positions from six lessons, the same each time, others on a retake', () => {
    const d = data();
    const first = pickPositions(900, lessons(d, 900), 0, TRACKS);
    expect(pickPositions(900, lessons(d, 900), 0, TRACKS)).toEqual(first);
    // The step has four unit lessons: fewer than six, so lessons repeat but positions do not.
    expect(new Set(first).size).toBe(first.length);
    const wide = [track('tactics', ['a'], 9)];
    const nine = stepsOf(d.profile, buildCourse(d.profile, wide, undefined, PLAN).stops)[0]!.lessons;
    const six = pickPositions(900, nine, 0, wide);
    expect(six).toHaveLength(6);
    expect(new Set(six.map((x) => readItem(x).id)).size).toBe(6);
    const again = pickPositions(900, nine, 1, wide);
    expect(again.filter((x) => six.includes(x)).length).toBeLessThan(3);
    for (const item of six) expect(lessonAsk(item, nine, wide)!.ask.accept.length).toBeGreaterThan(0);
  });

  it('accepts every listed move and any mate', () => {
    const d = data();
    const stop = lessons(d, 900).find((x) => x.kind === 'unit')!;
    expect(lessonAsk(`L|${stop.ref}|1`, [stop], TRACKS)!.ask).toMatchObject({ main: 'h1h8', accept: ['h1h8'], why: 'Check.' });
    expect(lessonAsk(`L|${stop.ref}|2`, [stop], TRACKS)!.ask).toMatchObject({ main: 'h1h7', ask: 'Find the best move.' });
  });

  it('takes puzzles never seen, near the step\'s rating', () => {
    const seen = new Set(pool.slice(0, 20).map((p) => p.id));
    const six = pickPuzzles(900, pool, seen, 0, 6);
    expect(six).toHaveLength(6);
    expect(new Set(six.map((p) => p.id)).size).toBe(6);
    for (const p of six) {
      expect(seen.has(p.id)).toBe(false);
      expect(Math.abs(p.rating - PUZZLE_TARGET[900]!)).toBeLessThanOrEqual(60);
    }
    expect(pickPuzzles(900, pool, seen, 0, 6)).toEqual(six);
    expect(pickPuzzles(900, pool, new Set([...seen, ...six.map((p) => p.id)]), 1, 6).some((p) => six.includes(p))).toBe(false);
  });

  it('has themes and a puzzle rating for every step', () => {
    for (let to = 900; to <= 2100; to += 100) {
      expect(STEP_THEMES[to]!.length).toBeGreaterThan(2);
      expect(Math.abs(PUZZLE_TARGET[to]! - to - 100)).toBeLessThan(200);
    }
  });

  it('is not made without puzzle files', async () => {
    await expect(buildTest(data().profile, 900, new Set(), course(data()).stops, TRACKS)).rejects.toThrow();
  });
});

describe('the plan', () => {
  it('names the test or game that is next and ticks it off when it is put off', async () => {
    const tracks = await loadTracks();
    const s = await open();
    for (const x of buildCourse(s.data.profile, tracks).stops.filter((x) => x.part.n === 1 && x.kind !== 'test' && x.kind !== 'game'))
      s.data.profile.units = { ...s.data.profile.units, [x.key]: { c: 1, t: 1 } };
    s.data.profile.plan = buildPlan(s.data);
    const slot = () => s.data.profile.plan!.steps.find((x) => x.kind === 'test' || x.kind === 'match' || x.kind === 'unit' || x.kind === 'opening')!;
    expect(slot()).toMatchObject({ kind: 'test', ref: String(plan[0]!.to), done: 0 });
    expect(stepRoute(slot())).toBe(`/step/${plan[0]!.to}/test`);
    expect(topUpPlan(s.data)).toBeNull();
    await putOff(s, plan[0]!.to!);
    expect(slot().done).toBe(1);
    expect(s.data.profile.plan.steps.some((x) => /Stage|roadmap/i.test(x.reason))).toBe(false);
  });
});

describe('backups', () => {
  it('carry the steps there and back', () => {
    const d = data();
    d.profile.steps = { 900: { test: { t: 1, ok: 10, of: 12, tries: 1 }, best: 10, passed: 1, game: { t: 2, id: 'g' }, later: 3 } };
    expect(readBackup(exportJson(d)).data.profile.steps).toEqual(d.profile.steps);
  });

  it('drop a bad step and keep the rest', () => {
    const d = data();
    d.profile.steps = { 900: { passed: 1 }, 1000: { passed: 'yes' } as never, 1100: 4 as never, 1200: { game: { t: 1 } } as never };
    expect(readBackup(exportJson(d)).data.profile.steps).toEqual({ 900: { passed: 1 } });
    d.profile.steps = 'no' as never;
    expect(readBackup(exportJson(d)).data.profile.steps).toBeUndefined();
  });

  it('read a profile from before the ladder', () => {
    expect(readBackup(exportJson(data())).data.profile.steps).toBeUndefined();
  });
});

describe('test questions', () => {
  it('come only from positions with one clear best move, with plenty for every step', async () => {
    const tracks = await loadTracks();
    for (const [id, steps] of Object.entries(unclear)) {
      const unit = findUnit(tracks, id)?.unit;
      for (const i of steps) expect(unit?.bites[i]?.k, `${id} ${i}`).toBe('line');
    }
    const p = emptyData().profile;
    const stops = buildCourse(p, tracks).stops;
    for (const step of stepsOf(p, stops)) {
      const asked = new Set<string>();
      for (const tries of [0, 1, 2, 3]) for (const x of pickPositions(step.to, step.lessons, tries, tracks)) {
        const { kind, id, n } = readItem(x);
        if (kind === 'L') expect(unclear[id]?.includes(n) ?? false, x).toBe(false);
        asked.add(x);
      }
      // Two tests with nothing in common, even at the first step.
      expect(asked.size, `${step.to}`).toBeGreaterThanOrEqual(12);
    }
  }, 60_000);
});
