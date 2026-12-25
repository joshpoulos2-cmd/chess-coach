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

/** Keeps how things stood at the first open of each day, for the last few days. */
export async function takeSnapshot(store: SnapshotStore, data: AppData, now = Date.now(), extras = readExtras()) {
  if (!data.profile.onboarded) return;
  const today = dayKey(now);
  const days = await store.days();
  if (days.includes(today)) return;
  await store.put(today, makeBackup(data, now, extras));
  const old = [...days, today].sort().slice(0, -KEEP);
  await Promise.all(old.map((d) => store.remove(d)));
}

/** A copy of what is about to be replaced by a restore, kept beside that day's first-open copy. */
export const BEFORE = '~';
export async function keepBeforeRestore(store: SnapshotStore, data: AppData, now = Date.now(), extras = readExtras()) {
  if (!data.profile.onboarded) return;
  // The day's first is never replaced: it may be the real progress, and a second restore only a wrong file.
  const first = dayKey(now) + BEFORE;
  await store.put((await store.days()).includes(first) ? first + BEFORE : first, makeBackup(data, now, extras));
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
