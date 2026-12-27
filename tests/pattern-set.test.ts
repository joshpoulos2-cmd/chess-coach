import { describe, expect, it } from 'vitest';
import { exportJson, readBackup } from '../src/core/backup';
import { applyThemes } from '../src/core/elo';
import { forgetSet, keepSet, keptSet, knowsIt, newSet, setScore } from '../src/core/patternSet';
import { climb, patternTarget, targetRating } from '../src/core/select';
import { emptyData, memoryBackend, Store } from '../src/core/store';

const fresh = async () => {
  const store = new Store(memoryBackend({ saved: null as never }));
  await store.init();
  return store;
};

describe('how hard a pattern puzzle is', () => {
  it('follows your puzzle rating until the pattern has five attempts, then the pattern, within 300', () => {
    expect(patternTarget(1000)).toBe(targetRating(1000));
    expect(patternTarget(1000, { elo: 1200, n: 4 })).toBe(targetRating(1000));
    expect(patternTarget(1000, { elo: 1200, n: 5 })).toBe(targetRating(1200));
    expect(patternTarget(1000, { elo: 1800, n: 20 })).toBe(targetRating(1300));
    expect(patternTarget(1000, { elo: 400, n: 20 })).toBe(targetRating(700));
    expect(patternTarget(1000, { elo: 1200, n: 5 }, true)).toBe(targetRating(1200) + 100);
  });
  it('climbs inside a set with each right answer, and falls twice as fast with a miss', () => {
    expect(climb([])).toBe(0);
    expect(climb(Array(9).fill(true))).toBe(270);
    expect(climb(Array(14).fill(true))).toBe(300);
    expect(climb([true, true, true, true, false, false])).toBe(0);
    expect(climb(Array(5).fill(false))).toBe(-150);
    expect(climb([false, false, false, false, true])).toBe(-120);
    expect(patternTarget(1000, undefined, true, [true, true])).toBe(targetRating(1000) + 160);
  });
  it('rises with a run of right answers, while the puzzle rating stays', async () => {
    const p = (await fresh()).data.profile;
    const elo = p.elo.puzzle;
    const targets = Array.from({ length: 12 }, () => {
      const target = patternTarget(elo, p.themes.hangingPiece);
      applyThemes(p, ['hangingPiece'], target, 1);
      return target;
    });
    expect(targets.at(-1)!).toBeGreaterThan(targets[0]!);
    expect(p.elo.puzzle).toBe(elo);
  });
});

describe('a set of one pattern', () => {
  it('is ten, or what the plan has left of the pattern', () => {
    const p = emptyData().profile;
    expect(newSet(p, 'pin', '2026-01-01').of).toBe(10);
    p.plan = { date: '2026-01-01', minutes: 10, steps: [{ kind: 'puzzles', ref: 'pin', target: 8, done: 5, title: '', reason: '' }] };
    expect(newSet(p, 'pin', '2026-01-01').of).toBe(3);
    expect(newSet(p, 'fork', '2026-01-01').of).toBe(10);
    expect(newSet(p, 'pin', '2026-01-02').of).toBe(10);
  });
  it('keeps its place through a backup, for a day', async () => {
    const store = await fresh();
    await keepSet(store, 'pin', { of: 10, results: [true, false], harder: true }, 1000);
    const back = readBackup(exportJson(store.data)).data.profile;
    expect(keptSet(back, 'pin', 2000)).toEqual({ of: 10, results: [true, false], harder: true });
    expect(keptSet(back, 'fork', 2000)).toBeNull();
    expect(keptSet(back, 'pin', 1000 + 86_400_001)).toBeNull();
    await forgetSet(store, 'pin');
    expect(keptSet(store.data.profile, 'pin', 2000)).toBeNull();
  });
  it('counts the right ones and the best run, and passes at eight in ten', () => {
    const results = [true, true, false, true, true, true, false, true, true, true];
    expect(setScore(results)).toEqual({ right: 8, best: 3 });
    expect(knowsIt({ of: 10, results, harder: false })).toBe(true);
    expect(knowsIt({ of: 10, results: [...results.slice(1), false], harder: false })).toBe(false);
    expect(knowsIt({ of: 3, results: [true, true, false], harder: false })).toBe(false);
  });
});
