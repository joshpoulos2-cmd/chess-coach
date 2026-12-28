import { openDB } from 'idb';
import { reopening } from './idb';
import { makeBackup, readBackup } from './backup';
import { readExtras, type Extras } from './extras';
import { dayKey } from './stats';
import type { AppData } from './types';

export const KEEP = 5;

export interface SnapshotStore {
  days(): Promise<string[]>;
  get(day: string): Promise<string | undefined>;
  put(day: string, json: string): Promise<void>;
  remove(day: string): Promise<void>;
}

/** A separate database, so a damaged or replaced main one leaves these alone. */
export function idbSnapshots(name = 'chess-coach-snapshots'): SnapshotStore {
  const use = reopening((lost) => openDB(name, 1, { upgrade(d) { d.createObjectStore('days'); }, terminated: lost }));
  return {
    days: () => use(async (d) => (await d.getAllKeys('days')) as string[]),
    get: (day) => use((d) => d.get('days', day)),
    put: (day, json) => use(async (d) => void (await d.put('days', json, day))),
    remove: (day) => use((d) => d.delete('days', day)),
  };
}

export function memorySnapshots(): SnapshotStore {
  const all = new Map<string, string>();
  return {
    days: async () => [...all.keys()],
    get: async (day) => all.get(day),
    put: async (day, json) => void all.set(day, json),
    remove: async (day) => void all.delete(day),
  };
}

/** The date a copy is filed under, whichever kind it is. */
export const dayOf = (key: string) => key.slice(0, 10);

/** Copies of the last few days are kept, whatever kinds each has. */
async function prune(store: SnapshotStore) {
  const keys = await store.days();
  const keep = new Set([...new Set(keys.map(dayOf))].sort().slice(-KEEP));
  await Promise.all(keys.filter((k) => !keep.has(dayOf(k))).map((k) => store.remove(k)));
}

/** Keeps how things stood at the first open of each day. */
export async function takeSnapshot(store: SnapshotStore, data: AppData, now = Date.now(), extras = readExtras()) {
  if (!data.profile.onboarded) return;
  const today = dayKey(now);
  if ((await store.days()).includes(today)) return;
  await store.put(today, makeBackup(data, now, extras));
  await prune(store);
}

/** And beside it, how they stood when the app was last put away that day. */
export const LATER = '+';
export async function keepLatest(store: SnapshotStore, data: AppData, now = Date.now(), extras = readExtras()) {
  if (!data.profile.onboarded) return;
  await store.put(dayKey(now) + LATER, makeBackup(data, now, extras));
  await prune(store);
}

/**
 * The copies the app makes by itself: one on the first opening of each day, and another when it is put away
 * with something changed since the last one.
 */
export function copier(source: { data: AppData; version: number }, store: SnapshotStore) {
  let copied = -1;
  return {
    async opened() {
      const { version } = source;
      await takeSnapshot(store, source.data);
      if (copied < 0) copied = version;
    },
    async away() {
      const { version } = source;
      if (version === copied) return;
      await keepLatest(store, source.data);
      copied = version;
    },
  };
}

/** A copy of what is about to be replaced by a restore, kept beside that day's first-open copy. */
export const BEFORE = '~';
export async function keepBeforeRestore(store: SnapshotStore, data: AppData, now = Date.now(), extras = readExtras()) {
  if (!data.profile.onboarded) return;
  // The day's first is never replaced: it may be the real progress, and a second restore only a wrong file.
  const first = dayKey(now) + BEFORE;
  await store.put((await store.days()).includes(first) ? first + BEFORE : first, makeBackup(data, now, extras));
}

/** What to bring back when the progress itself is gone: the newest copy, one set aside by a restore only for want of another. */
export async function latestCopy(store: SnapshotStore) {
  const all = await listSnapshots(store);
  return all.find((c) => !c.day.endsWith(BEFORE)) ?? all[0] ?? null;
}
export type Copy = NonNullable<Awaited<ReturnType<typeof latestCopy>>>;

/** Asks the browser, the once, not to clear what the app stores when the phone runs short of room. */
export async function askToKeep(
  storage: Pick<StorageManager, 'persist' | 'persisted'> | undefined = globalThis.navigator?.storage,
  asked: Pick<Storage, 'getItem' | 'setItem'> = localStorage,
) {
  try {
    if (!storage?.persist || asked.getItem('asked-to-keep') || await storage.persisted()) return;
    asked.setItem('asked-to-keep', '1');
    await storage.persist();
  } catch { /* A browser that will not say is left alone. */ }
}

export async function listSnapshots(store: SnapshotStore) {
  const out: { day: string; summary: string; data: AppData; extras: Extras }[] = [];
  for (const day of (await store.days()).sort().reverse()) {
    const json = await store.get(day);
    if (!json) continue;
    try { out.push({ day, ...readBackup(json) }); } catch { /* a damaged one is not offered */ }
  }
  return out;
}

export const snapshots = () => (shared ??= idbSnapshots());
let shared: SnapshotStore | null = null;
