import { describe, expect, it } from 'vitest';
import { readBackup, makeBackup } from '../src/core/backup';
import { cheering, gameBurst, runMilestone, thirdCrown, watchPlan } from '../src/core/cheer';
import { emptyData, memoryBackend, Store } from '../src/core/store';
import { dayKey } from '../src/core/stats';
import type { Plan } from '../src/core/types';

const plan = (done: number): Plan => ({ date: dayKey(), minutes: 20, steps: [{ kind: 'puzzles', target: 2, done, title: '', reason: '' }] });

describe('what earns a burst', () => {
  it('a third crown, once', () => {
    expect(thirdCrown(2, 3)).toBe(true);
    expect(thirdCrown(3, 3)).toBe(false);
    expect(thirdCrown(1, 2)).toBe(false);
  });
  it('a step game is big, a rated win small, the rest nothing', () => {
    expect(gameBurst(1, true, 0.5)).toBe('big');
    expect(gameBurst(0, true, 1)).toBe('small');
    expect(gameBurst(0, false, 1)).toBeNull();
    expect(gameBurst(0, true, 0.5)).toBeNull();
    expect(gameBurst(0, true, 0)).toBeNull();
  });
  it('runs of 3, 5, 10, 15, 20 and on', () => {
    expect(Array.from({ length: 31 }, (_, n) => n).filter(runMilestone)).toEqual([3, 5, 10, 15, 20, 25, 30]);
  });
  it('the day\'s plan when it is finished, and never again', async () => {
    const store = new Store(memoryBackend());
    await store.commit((tx) => { tx.profile.plan = plan(0); });
    let fired = 0;
    watchPlan(store, () => fired++);
    const solve = () => store.commit((tx) => { tx.profile.plan!.steps[0]!.done++; });
    await solve();
    expect(fired).toBe(0);
    await solve();
    expect(fired).toBe(1);
    await solve();
    // Remade for other minutes and finished again the same day.
    await store.commit((tx) => { tx.profile.plan = plan(1); });
    await solve();
    expect(fired).toBe(1);
  });
  it('says nothing of a plan already finished when the app opens or a backup is restored', async () => {
    const store = new Store(memoryBackend());
    let fired = 0;
    await store.commit((tx) => { tx.profile.plan = plan(2); });
    watchPlan(store, () => fired++);
    await store.commit(() => {});
    await store.commit((tx) => { tx.profile.plan = plan(0); });
    const restored = emptyData();
    restored.profile.plan = plan(2);
    await store.replace(restored);
    expect(fired).toBe(0);
  });
});

describe('the Celebrations setting', () => {
  it('is on until turned off', () => {
    const s = emptyData().profile.settings;
    expect(cheering(s)).toBe(true);
    expect(cheering({ ...s, celebrate: false })).toBe(false);
  });
  it('is kept by a backup, and anything but yes or no is refused', () => {
    const data = emptyData();
    data.profile.settings.celebrate = false;
    expect(readBackup(makeBackup(data)).data.profile.settings.celebrate).toBe(false);
    data.profile.settings.celebrate = 'no' as unknown as boolean;
    expect(() => readBackup(makeBackup(data))).toThrow(/settings/);
  });
});
