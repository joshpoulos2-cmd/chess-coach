import { describe, expect, it } from 'vitest';
import { makeBackup, readBackup } from '../src/core/backup';
import { expected } from '../src/core/elo';
import { heldPuzzle, margin, puzzleStep, puzzleText, RD_NEW, rdAfter, setRatings, uncertainty } from '../src/core/rating';
import { ratedGames, readStats, startFrom, statsUrl, validName } from '../src/core/realRating';
import { firstTry, recordPuzzle } from '../src/core/record';
import { roadmap } from '../src/core/roadmap';
import { emptyData, memoryBackend, migrate, Store } from '../src/core/store';
import type { LogEntry, Puzzle, PuzzleMode } from '../src/core/types';

const seeded = (seed: number) => () => {
  seed = (seed + 0x6d2b79f5) | 0;
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};

/** Placement, then training with 40 percent themed (which the solver finds 200 easier). */
function simulate(truth: number, start: number, puzzles: number, rng: () => number) {
  const normal = (sd: number) => sd * Math.sqrt(-2 * Math.log(1 - rng())) * Math.cos(2 * Math.PI * rng());
  let s: { elo: number; rd: number; t?: number } = { elo: start, rd: RD_NEW };
  for (let i = 0; i < puzzles; i++) {
    const themed = i >= 10 && rng() < 0.4;
    const listed = s.elo - (i < 10 ? 0 : 75) + normal(40);
    // How hard the puzzle really is differs from what it says.
    const solved = rng() < expected(truth + (themed ? 200 : 0), listed + normal(70)) ? 1 : 0;
    if (!themed) s = puzzleStep(s, listed, solved, i);
  }
  return s;
}

describe('a puzzle rating you can trust', () => {
  it('is right on average and inside its range after 150 puzzles, 40 percent themed', () => {
    const rng = seeded(11);
    // Starting points within 500 of the truth. Further out it takes longer: 800 to a true 1600 is
    // still about 30 low after 150 puzzles.
    for (const [truth, start] of [[1000, 800], [700, 800], [500, 800], [1000, 1300], [700, 1000]] as const) {
      const runs = Array.from({ length: 1000 }, () => simulate(truth, start, 150, rng));
      const bias = runs.reduce((a, r) => a + r.elo - truth, 0) / runs.length;
      const inside = runs.filter((r) => Math.abs(r.elo - truth) <= margin(r.rd)).length / runs.length;
      expect(Math.abs(bias), `bias ${truth} from ${start}`).toBeLessThan(15);
      expect(inside, `coverage ${truth} from ${start}`).toBeGreaterThanOrEqual(0.9);
    }
  });

  it('shows the range until settled, and it grows again when idle', () => {
    const p = emptyData().profile;
    p.elo.puzzle = 1130;
    expect(puzzleText(p, 0)).toBe('1130 ± 700');
    p.puzzleRd = 75;
    expect(puzzleText(p, 0)).toBe('1130 ± 150');
    p.puzzleRd = 59;
    p.puzzleAt = 0;
    expect(puzzleText(p, 0)).toBe('1130');
    expect(puzzleText(p, 3650 * 86_400_000)).toBe('1130 ± 700');
    expect(uncertainty({ elo: 1, n: 0, rd: 60, t: 0 }, 0)).toBe(120);
  });
});

const puz: Puzzle = { id: 'x', fen: '', moves: [], rating: 1000, themes: ['fork'] };
async function fresh() {
  const store = new Store(memoryBackend());
  await store.init();
  return store;
}

describe('what moves the puzzle rating', () => {
  it('moves on untold puzzles only', async () => {
    for (const mode of ['theme', 'drill', 'set', 'review', 'rush', 'streak', 'daily'] as PuzzleMode[]) {
      const store = await fresh();
      await recordPuzzle(store, puz, { ok: true, ms: 1, mode });
      expect([mode, store.data.profile.elo.puzzle, store.data.profile.puzzleRd]).toEqual([mode, 800, undefined]);
    }
    for (const mode of ['train', 'placement'] as PuzzleMode[]) {
      const store = await fresh();
      await recordPuzzle(store, puz, { ok: true, ms: 1, mode });
      expect(store.data.profile.elo.puzzle).toBeGreaterThan(900);
      expect(store.data.profile.puzzleRd).toBeLessThan(RD_NEW);
    }
  });
  it('still rates the theme in themed practice', async () => {
    const store = await fresh();
    await recordPuzzle(store, puz, { ok: true, ms: 1, mode: 'theme' });
    expect(store.data.profile.themes.fork!.n).toBe(1);
  });
  it('counts a hint as a miss', async () => {
    expect(firstTry({ wrong: false, hint: true })).toBe(false);
    expect(firstTry({ wrong: false, hint: false })).toBe(true);
    const store = await fresh();
    await recordPuzzle(store, puz, { ok: firstTry({ wrong: false, hint: true }), ms: 1, mode: 'train' });
    expect(store.data.profile.elo.puzzle).toBeLessThan(800);
  });
});

function old() {
  const data = emptyData();
  Object.assign(data.profile, {
    onboarded: true, experience: 'casual', elo: { puzzle: 1400, play: 1100 }, count: { puzzle: 50, play: 4 },
    roadmapStart: 1, pathPoints: 40, themes: { fork: { elo: 1500, n: 20, ok: 15 } },
    tc: { bullet: { elo: 900, n: 1 }, blitz: { elo: 950, n: 2 }, rapid: { elo: 1000, n: 3 } },
  });
  data.log = [{ id: 'e', t: 1, k: 'puzzle', pid: 'p', rating: 1100, themes: ['fork'], ok: true, ms: 1, mode: 'train', elo: 1400 } satisfies LogEntry];
  return data;
}

describe('starting again at 800', () => {
  it('is offered once to an earlier profile and changes nothing by itself', () => {
    const data = migrate(old(), 1);
    expect([data.profile.offerReset, data.profile.puzzleRd, data.profile.elo.puzzle]).toEqual([true, rdAfter(1), 1400]);
    data.profile.offerReset = false;
    expect(migrate(data, 1).profile.offerReset).toBe(false);
    expect(migrate(emptyData(), 1).profile.offerReset).toBeUndefined();
  });
  it('sets every rating, keeps the old ones and leaves the rest alone', () => {
    const data = migrate(old(), 1);
    const before = structuredClone(data);
    data.profile.settings.strength = 1500;
    setRatings(data.profile, 800, 9);
    const p = data.profile;
    expect([p.elo, p.count, p.puzzleRd, p.rd]).toEqual([{ puzzle: 800, play: 800 }, { puzzle: 0, play: 0 }, 300, 300]);
    expect(Object.values(p.tc!)).toEqual(Array(3).fill({ elo: 800, n: 0, rd: 300, t: 9 }));
    expect(p.themes.fork).toEqual({ elo: 800, n: 20, ok: 15 });
    expect(p.resets).toEqual([{ t: 9, to: 800, puzzle: 1400, play: 1100, tc: before.profile.tc, themes: { fork: { elo: 1500, n: 20 } } }]);
    expect([p.offerReset, p.settings.strength, heldPuzzle(p)]).toEqual([false, undefined, 1400]);
    expect([data.log, data.cards, p.pathPoints, p.roadmapStart, p.plan]).toEqual([before.log, before.cards, 40, 1, before.profile.plan]);
  });
  it('does not take back a roadmap stage', () => {
    const data = migrate(old(), 1);
    const before = roadmap(data);
    setRatings(data.profile, 800);
    const after = roadmap(data);
    expect(after.current.n).toBe(before.current.n);
    expect(after.stages[0]!.goals.map((g) => g.done)).toEqual(before.stages[0]!.goals.map((g) => g.done));
  });
});

describe('play ratings from before the bots were made stronger', () => {
  it('are unsure again once, and say why, after games against the weaker bots', () => {
    const data = emptyData();
    Object.assign(data.profile, { onboarded: true, puzzleRd: 90, rd: 60, ratingsVersion: 10, elo: { puzzle: 1200, play: 1100 }, count: { puzzle: 50, play: 30 } });
    data.profile.tc = { bullet: { elo: 1100, n: 0 }, blitz: { elo: 1100, n: 0 }, rapid: { elo: 1180, n: 12, rd: 70, t: 5 } };
    const p = migrate(data, 1).profile;
    expect([p.elo.play, p.rd, p.tc!.rapid, p.tc!.blitz.rd, p.botsNote]).toEqual([1100, 200, { elo: 1180, n: 12, rd: 200, t: 5 }, undefined, true]);
    // Only once, and never for someone who has not played.
    p.rd = 80; delete p.botsNote;
    expect([migrate({ ...data, profile: p }, 1).profile.rd, p.botsNote]).toEqual([80, undefined]);
    const fresh = emptyData();
    Object.assign(fresh.profile, { onboarded: true, puzzleRd: 90, rd: 120, ratingsVersion: 10 });
    expect([migrate(fresh, 1).profile.rd, fresh.profile.botsNote]).toEqual([120, undefined]);
  });
});

describe('real ratings', () => {
  it('reads both sites and skips speeds never played', () => {
    expect(readStats('chesscom', { chess_rapid: { last: { rating: 912 } }, chess_blitz: {}, tactics: {} })).toEqual({ rapid: 912 });
    expect(readStats('lichess', { perfs: { rapid: { games: 0, rating: 1500 }, blitz: { games: 3, rating: 1301 } } })).toEqual({ blitz: 1301 });
    expect(readStats('lichess', null)).toEqual({});
  });
  it('only ever asks the chosen site, with a plain name', () => {
    expect(statsUrl('chesscom', 'AbC')).toBe('https://api.chess.com/pub/player/abc/stats');
    expect(statsUrl('lichess', 'AbC')).toBe('https://lichess.org/api/user/AbC');
    expect([validName('a_b-1'), validName('a/b'), validName('..'), validName('a b')]).toEqual([true, false, false, false]);
  });
  it('starts each clock from its own rating', () => {
    const p = emptyData().profile;
    startFrom(p, { rapid: 900, blitz: 800 }, 7);
    expect([p.elo.play, p.tc!.rapid.elo, p.tc!.blitz.elo, p.tc!.bullet.elo, p.rd, ratedGames(p)]).toEqual([900, 900, 800, 900, 200, 0]);
  });
});

describe('backups', () => {
  const data = () => {
    const d = migrate(old(), 1);
    setRatings(d.profile, 800, 5);
    d.profile.real = { source: 'lichess', name: 'a_b', at: 5, ratings: { rapid: 900 } };
    return d;
  };
  it('keeps the new fields', () => {
    const p = readBackup(makeBackup(data())).data.profile;
    expect([p.puzzleRd, p.puzzleAt, p.resets![0]!.puzzle, p.offerReset, p.real!.ratings.rapid]).toEqual([300, 5, 1400, false, 900]);
  });
  it('refuses damaged ones', () => {
    for (const patch of [{ puzzleRd: 'x' }, { puzzleRd: -1 }, { puzzleAt: null }, { offerReset: 1 }, { ratingsVersion: 'a' },
      { real: { source: 'x', name: 'a', at: 1, ratings: {} } }, { real: { source: 'lichess', name: 'a', at: 1, ratings: { rapid: 'a' } } }, { resets: [{ t: 1 }] }, { resets: {} }]) {
      const d = data();
      Object.assign(d.profile, patch);
      expect(() => readBackup(makeBackup(d)), JSON.stringify(patch)).toThrow('damaged');
    }
  });
});
