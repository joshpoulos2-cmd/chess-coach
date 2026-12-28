import { describe, expect, it } from 'vitest';
import { makeBackup, readBackup } from '../src/core/backup';
import { askToKeep, copier, KEEP, keepBeforeRestore, keepLatest, latestCopy, listSnapshots, memorySnapshots, takeSnapshot } from '../src/core/snapshots';
import { dayKey } from '../src/core/stats';
import { emptyData, memoryBackend, Store, type Disk } from '../src/core/store';
import type { AppData } from '../src/core/types';

const data = (): AppData => {
  const d = emptyData();
  d.profile.onboarded = true;
  return d;
};
const at = (n: number) => new Date(2026, 11, n, 12).getTime();

describe('copies the app makes itself', () => {
  it('makes one on opening, and again on leaving only when something changed', async () => {
    const snaps = memorySnapshots();
    const source = { data: data(), version: 1 };
    const copies = copier(source, snaps);
    await copies.opened();
    const today = dayKey(Date.now());
    expect(await snaps.days()).toEqual([today]);
    await copies.away();
    expect(await snaps.days()).toEqual([today]);
    source.data.profile.rushBest = 7;
    source.version = 2;
    await copies.away();
    expect((await latestCopy(snaps))!.data.profile.rushBest).toBe(7);
    // The morning's is still there to go back to.
    expect(readBackup((await snaps.get(today))!).data.profile.rushBest).toBe(0);
  });

  it('keeps five days, however many copies each has', async () => {
    const snaps = memorySnapshots(), d = data();
    for (let n = 1; n <= 8; n++) {
      await takeSnapshot(snaps, d, at(n));
      await keepLatest(snaps, d, at(n));
    }
    const days = [...new Set((await snaps.days()).map((k) => k.slice(0, 10)))].sort();
    expect(days).toEqual([4, 5, 6, 7, 8].map((n) => dayKey(at(n))));
    expect(await snaps.days()).toHaveLength(KEEP * 2);
  });

  it('copies nothing before there is anything to lose', async () => {
    const snaps = memorySnapshots();
    await takeSnapshot(snaps, emptyData(), at(1));
    await keepLatest(snaps, emptyData(), at(1));
    expect(await latestCopy(snaps)).toBeNull();
  });

  it('offers the newest copy, not one set aside by a restore', async () => {
    const snaps = memorySnapshots(), d = data();
    await takeSnapshot(snaps, d, at(1));
    d.profile.rushBest = 3;
    await keepLatest(snaps, d, at(2));
    d.profile.rushBest = 9;
    await keepBeforeRestore(snaps, d, at(3));
    expect((await latestCopy(snaps))!.data.profile.rushBest).toBe(3);
  });

  it('brings a copy back over data that cannot be read', async () => {
    const snaps = memorySnapshots(), d = data();
    d.profile.rushBest = 4;
    await takeSnapshot(snaps, d, at(1));
    const disk: Disk = { saved: null };
    const broken = memoryBackend(disk);
    const store = new Store({ ...broken, load: async () => { throw new Error('damaged'); } });
    await store.init();
    expect(store.unread).toBe(true);
    await store.replace((await latestCopy(snaps))!.data);
    expect([store.unread, store.data.profile.rushBest, disk.saved!.data.profile.rushBest]).toEqual([false, 4, 4]);
  });

  it('notes when progress was last written, and keeps that in a backup', async () => {
    const store = new Store(memoryBackend());
    await store.init();
    await store.commit((tx) => { tx.profile.onboarded = true; });
    expect(store.data.profile.savedAt).toBeGreaterThan(0);
    expect(readBackup(makeBackup(store.data)).data.profile.savedAt).toBe(store.data.profile.savedAt);
    expect(await listSnapshots(memorySnapshots())).toEqual([]);
  });
});

describe('asking the browser to keep the data', () => {
  const fake = (already: boolean) => {
    const notes = new Map<string, string>();
    let asked = 0;
    return {
      storage: { persisted: async () => already, persist: async () => (asked++, false) },
      notes: { getItem: (k: string) => notes.get(k) ?? null, setItem: (k: string, v: string) => void notes.set(k, v) },
      asked: () => asked,
    };
  };

  it('asks once and no more, even after a refusal', async () => {
    const f = fake(false);
    await askToKeep(f.storage, f.notes);
    await askToKeep(f.storage, f.notes);
    expect(f.asked()).toBe(1);
  });

  it('does not ask when the data is kept already, or the browser cannot be asked', async () => {
    const f = fake(true);
    await askToKeep(f.storage, f.notes);
    await askToKeep(undefined, f.notes);
    expect(f.asked()).toBe(0);
  });
});
