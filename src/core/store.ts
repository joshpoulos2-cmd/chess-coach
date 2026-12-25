import { seedDailies } from './dailyPuzzle';
import { levelFor } from './elo';
import { seedPathPoints } from './pathSeed';
import { RATINGS_VERSION, RD_START, rdAfter, seedRatings } from './rating';
import { openDB, type IDBPDatabase } from 'idb';
import { reopening } from './idb';
import type { Study } from './study';
import type { AppData, Card, CurrentGame, Game, LogEntry, Profile } from './types';

export const SCHEMA = 1;

export const defaultProfile = (): Profile => ({
  onboarded: false,
  created: Date.now(),
  experience: 'rules',
  elo: { puzzle: 800, play: 700 },
  count: { puzzle: 0, play: 0 },
  themes: {},
  settings: { minutes: 20, board: 'wood', sound: true, haptics: true, coords: true, readAloud: false, theme: 'dark', coach: null, time: 'none', pieces: 'wood', look: 2, bot: '',
      aids: { bar: false, suggest: false, threats: false, feedback: false },
      studyAids: { bar: true, suggest: true, threats: true, feedback: true } },
  days: {},
  lessons: {},
  lines: {},
  repertoire: [],
  endgames: {},
  models: {},
  rushBest: 0,
  plan: null,
  pending: null,
  lastBackup: 0,
  installDismissed: false,
});

export const emptyData = (): AppData => ({ profile: defaultProfile(), log: [], cards: {}, games: {}, current: null });

/** Upgrades data written by older schema versions. Add one entry per new version. */
const MIGRATIONS: Record<number, (d: AppData) => AppData> = {};

export function migrate(data: AppData, from: number): AppData {
  if (from > SCHEMA) throw new Error('This data comes from a newer version of the app.');
  for (let v = from; v < SCHEMA; v++) data = MIGRATIONS[v]?.(data) ?? data;
  const base = defaultProfile();
  const p = data.profile;
  data.profile = { ...base, ...p, settings: { ...base.settings, ...p.settings } };
  // Settings saved before the wood look: whoever still has the old defaults never chose.
  if (p.settings && !p.settings.look) {
    if (p.settings.board === 'moss') data.profile.settings.board = 'wood';
    if (p.settings.pieces === 'staunty') data.profile.settings.pieces = 'wood';
  }
  // Progress from before the puzzle trail counts towards it, once: after that the points are stored.
  const earned = p.pathPoints === undefined ? seedPathPoints(data.log) : 0;
  if (earned) data.profile.pathPoints = earned;
  // Daily puzzles solved before they were kept by date.
  const dailies = p.dailies ?? seedDailies(data.log, p.daily);
  if (dailies) data.profile.dailies = dailies;
  // Profiles from before the roadmap start at the stage their puzzle Elo has reached.
  if (data.profile.onboarded && !data.profile.roadmapStart) data.profile.roadmapStart = levelFor(data.profile.elo.puzzle);
  if (data.profile.onboarded && !data.profile.tc) data.profile.tc = seedRatings(data.profile);
  // Once: an untimed rating from only a few games was mostly a guess. Ratings you set yourself are left.
  if (data.profile.onboarded && data.profile.ratingsVersion === undefined) {
    const q = data.profile;
    // A missing deviation already counts as 200.
    if (!q.resets?.length && q.count.play < 10 && q.rd !== undefined) q.rd = Math.max(q.rd, RD_START);
    q.ratingsVersion = RATINGS_VERSION;
  }
  // Once, for profiles from before ratings carried a deviation: offer to start again, never do it unasked.
  if (data.profile.onboarded && data.profile.puzzleRd === undefined) {
    data.profile.puzzleRd = rdAfter(data.log.filter((e) => e.k === 'puzzle' && (e.mode === 'train' || e.mode === 'placement')).length);
    data.profile.offerReset = true;
  }
  return data;
}

export type Op =
  | { s: 'kv'; key: string; value: unknown }
  | { s: 'log'; value: LogEntry }
  | { s: 'cards'; value: Card }
  | { s: 'games'; value: Game }
  | { s: 'uncard'; key: string };

export interface Backend {
  load(): Promise<{ data: AppData; schema: number } | null>;
  write(ops: Op[]): Promise<void>;
  replace(data: AppData): Promise<void>;
}

const STORES = ['kv', 'log', 'cards', 'games'] as const;

export function idbBackend(name = 'chess-coach'): Backend {
  const use = reopening((lost) => openDB(name, 1, {
    upgrade(d) {
      d.createObjectStore('kv');
      for (const s of ['log', 'cards', 'games']) d.createObjectStore(s, { keyPath: 'id' });
    },
    terminated: lost,
  }));
  const put = (tx: ReturnType<IDBPDatabase['transaction']>, op: Op) => {
    if (op.s === 'uncard') return (tx.objectStore('cards') as unknown as { delete(k: string): Promise<unknown> }).delete(op.key);
    const store = tx.objectStore(op.s) as unknown as { put(v: unknown, k?: string): Promise<unknown> };
    return op.s === 'kv' ? store.put(op.value, op.key) : store.put(op.value);
  };
  return {
    load: () => use(async (d) => {
      const tx = d.transaction([...STORES]);
      const kv = tx.objectStore('kv');
      const [schema, profile, current, studies, log, cards, games] = await Promise.all([
        kv.get('schema'), kv.get('profile'), kv.get('current'), kv.get('studies'),
        tx.objectStore('log').getAll(), tx.objectStore('cards').getAll(), tx.objectStore('games').getAll(),
      ]);
      if (!profile) return null;
      const byId = <T extends { id: string }>(a: T[]) => Object.fromEntries(a.map((x) => [x.id, x]));
      return {
        schema: (schema as number) ?? 1,
        data: {
          profile, current: current ?? null, ...(studies ? { studies: studies as Record<string, Study> } : {}),
          log: (log as LogEntry[]).sort((a, b) => a.t - b.t),
          cards: byId(cards as Card[]), games: byId(games as Game[]),
        },
      };
    }),
    write: (ops) => use(async (d) => {
      const tx = d.transaction([...STORES], 'readwrite');
      await Promise.all([...ops.map((op) => put(tx, op)), tx.done]);
    }),
    replace: (data) => use(async (d) => {
      // One transaction: either the whole backup lands or nothing changes.
      const tx = d.transaction([...STORES], 'readwrite');
      const jobs: Promise<unknown>[] = STORES.map((s) => tx.objectStore(s).clear());
      for (const op of allOps(data)) jobs.push(put(tx, op));
      await Promise.all([...jobs, tx.done]);
    }),
  };
}

export function allOps(data: AppData): Op[] {
  return [
    { s: 'kv', key: 'schema', value: SCHEMA },
    { s: 'kv', key: 'profile', value: data.profile },
    { s: 'kv', key: 'current', value: data.current },
    ...(data.studies ? [{ s: 'kv', key: 'studies', value: data.studies } as const] : []),
    ...data.log.map((value): Op => ({ s: 'log', value })),
    ...Object.values(data.cards).map((value): Op => ({ s: 'cards', value })),
    ...Object.values(data.games).map((value): Op => ({ s: 'games', value })),
  ];
}

/** Keeps only the last copy of each whole record, so that waiting writes do not pile up. */
function latest(ops: Op[]): Op[] {
  const last = new Map<string, number>();
  ops.forEach((op, i) => { if (op.s === 'kv') last.set(op.key, i); });
  return ops.filter((op, i) => op.s !== 'kv' || last.get(op.key) === i);
}

export function memoryBackend(): Backend {
  let saved: { data: AppData; schema: number } | null = null;
  return {
    async load() { return saved && structuredClone(saved); },
    async write(ops) {
      saved ??= { data: emptyData(), schema: SCHEMA };
      for (const op of structuredClone(ops)) {
        const d = saved.data;
        if (op.s === 'log') d.log = [...d.log.filter((e) => e.id !== op.value.id), op.value];
        else if (op.s === 'uncard') delete d.cards[op.key];
        else if (op.s === 'cards') d.cards[op.value.id] = op.value;
        else if (op.s === 'games') d.games[op.value.id] = op.value;
        else if (op.key === 'profile') d.profile = op.value as Profile;
        else if (op.key === 'current') d.current = op.value as CurrentGame | null;
        else if (op.key === 'studies') d.studies = op.value as Record<string, Study>;
      }
    },
    async replace(data) { saved = { data: structuredClone(data), schema: SCHEMA }; },
  };
}

export interface Tx {
  profile: Profile;
  data: AppData;
  log(e: LogEntry): void;
  card(c: Card): void;
  game(g: Game): void;
  current(g: CurrentGame | null): void;
  studies(all: Record<string, Study>): void;
  uncard(id: string): void;
}

export class Store {
  data: AppData = emptyData();
  /** Set when progress cannot be saved, shown as a banner. */
  error: string | null = null;
  version = 0;
  private queue: Promise<void> = Promise.resolve();
  private listeners = new Set<() => void>();
  private writable = true;
  /** True when what was saved could not be read at all. */
  unread = false;
  /** Writes that failed, to go again with the next one. */
  private unsaved: Op[] = [];

  constructor(private backend: Backend) {}

  async init() {
    try {
      const saved = await this.backend.load();
      if (saved) this.data = migrate(saved.data, saved.schema);
    } catch (e) {
      // Do not write over data we could not read.
      this.writable = false;
      this.unread = true;
      this.error = `Your saved progress could not be opened, so nothing new will be saved. ${(e as Error).message}`;
    }
    this.emit();
  }

  subscribe(fn: () => void) {
    this.listeners.add(fn);
    return () => void this.listeners.delete(fn);
  }

  private emit() {
    this.version++;
    for (const fn of this.listeners) fn();
  }

  /**
   * Memory changes synchronously and writes are queued in order, so rapid
   * calls never lose updates. Everything in one call lands atomically.
   */
  commit(fn: (tx: Tx) => void): Promise<void> {
    const ops: Op[] = [];
    const data = this.data;
    let touchedCurrent = false;
    let touchedStudies = false;
    fn({
      profile: data.profile,
      data,
      log: (e) => { data.log.push(e); ops.push({ s: 'log', value: e }); },
      card: (c) => { data.cards[c.id] = c; ops.push({ s: 'cards', value: c }); },
      game: (g) => { data.games[g.id] = g; ops.push({ s: 'games', value: g }); },
      current: (g) => { data.current = g; touchedCurrent = true; },
      studies: (all) => { data.studies = all; touchedStudies = true; },
      uncard: (id) => { delete data.cards[id]; ops.push({ s: 'uncard', key: id }); },
    });
    ops.push({ s: 'kv', key: 'schema', value: SCHEMA }, { s: 'kv', key: 'profile', value: data.profile });
    if (touchedCurrent) ops.push({ s: 'kv', key: 'current', value: data.current });
    if (touchedStudies) ops.push({ s: 'kv', key: 'studies', value: data.studies });
    const snapshot = structuredClone(ops);
    this.emit();
    return this.enqueue(async () => {
      const all = [...this.unsaved, ...snapshot];
      try {
        await this.backend.write(all);
      } catch (e) {
        this.unsaved = latest(all);
        throw e;
      }
      this.unsaved = [];
      if (this.error) { this.error = null; this.emit(); }
    });
  }

  replace(data: AppData): Promise<void> {
    const job = this.queue.then(async () => {
      await this.backend.replace(structuredClone(data));
      this.data = data;
      this.writable = true;
      this.unread = false;
      this.unsaved = [];
      this.error = null;
      this.emit();
    });
    this.queue = job.catch(() => {});
    return job;
  }

  flush() { return this.queue; }

  private enqueue(job: () => Promise<void>) {
    if (!this.writable) return this.queue;
    this.queue = this.queue.then(job).catch((e: Error) => {
      this.error = `Progress is not being saved on this device. Export a backup. ${e.message}`;
      this.emit();
    });
    return this.queue;
  }
}
