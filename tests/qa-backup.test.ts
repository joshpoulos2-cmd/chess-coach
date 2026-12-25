import { describe, expect, it } from 'vitest';
import firstRelease from './fixtures/first-release-backup.json';
import { exportJson, makeBackup, readBackup } from '../src/core/backup';
import { memoryBackend, Store } from '../src/core/store';

const old = JSON.stringify(firstRelease);

describe('backup files', () => {
  it('opens a file exported by the first release and loses nothing', () => {
    const was = JSON.parse(old).data;
    const { data } = readBackup(old);
    expect(data.log).toEqual(was.log);
    expect(data.cards).toEqual(was.cards);
    expect(data.games).toEqual(was.games);
    expect(data.current).toEqual(was.current);
    for (const [k, v] of Object.entries(was.profile)) {
      if (k === 'settings') for (const [s, x] of Object.entries(v as object)) expect(data.profile.settings[s as 'board']).toEqual(x);
      else if (k !== 'plan') expect(data.profile[k as 'elo']).toEqual(v);
    }
    expect(data.profile.onboarded).toBe(true);
  });

  it('restores exactly what was exported, and an export does not leave a backup due', async () => {
    const store = new Store(memoryBackend());
    await store.init();
    const { data } = readBackup(old);
    await store.replace(data);
    const at = Date.now() + 5000;
    const back = readBackup(exportJson(store.data, at)).data;
    expect(back.profile.lastBackup).toBe(at);
    expect({ ...back, profile: { ...back.profile, lastBackup: 0 } }).toEqual({ ...data, profile: { ...data.profile, lastBackup: 0 } });
  });

  it('refuses damaged files with a plain message', () => {
    const good = makeBackup(readBackup(old).data);
    expect(() => readBackup(good.slice(0, good.length - 40))).toThrow('not a Chess Coach backup');
    expect(() => readBackup('')).toThrow('not a Chess Coach backup');
    expect(() => readBackup('[]')).toThrow('not a Chess Coach backup');
    expect(() => readBackup(JSON.stringify({ ...JSON.parse(good), app: 'other' }))).toThrow('not a Chess Coach backup');
    const hurt = JSON.parse(good);
    hurt.data.profile.elo.puzzle = 'high';
    expect(() => readBackup(JSON.stringify(hurt))).toThrow(/damaged \(ratings\)/);
    const noLog = JSON.parse(good);
    delete noLog.data.log;
    expect(() => readBackup(JSON.stringify(noLog))).toThrow(/damaged \(history\)/);
    const newer = JSON.parse(good);
    newer.schema = 99;
    expect(() => readBackup(JSON.stringify(newer))).toThrow(/newer version/);
  });

  it('leaves progress untouched when a restore fails to read', async () => {
    const store = new Store(memoryBackend());
    await store.init();
    await store.replace(readBackup(old).data);
    const before = JSON.stringify(store.data);
    expect(() => readBackup('{"app":"chess-coach","schema":1,"exportedAt":1,"data":{}}')).toThrow();
    expect(JSON.stringify(store.data)).toBe(before);
  });
});

describe('restoring over progress', () => {
  it('keeps what was replaced, listed with the day copies', async () => {
    const { keepBeforeRestore, listSnapshots, memorySnapshots, takeSnapshot } = await import('../src/core/snapshots');
    const snaps = memorySnapshots();
    const mine = readBackup(old).data;
    await takeSnapshot(snaps, mine);
    mine.profile.elo.puzzle = 1500;
    await keepBeforeRestore(snaps, mine);
    const all = await listSnapshots(snaps);
    expect(all.map((s) => s.data.profile.elo.puzzle).sort()).toEqual([1120, 1500]);
    expect(all.some((s) => s.day.endsWith('~'))).toBe(true);
  });
});
