import { seedDailies } from './dailyPuzzle';
import { levelFor } from './elo';
import { seedPathPoints } from './pathSeed';
import { RATINGS_VERSION, RD_START, rdAfter, seedRatings } from './rating';
import { openDB, type IDBPDatabase } from 'idb';
import { reopening } from './idb';
import { claimLocal, ME } from './owner';
import { cleanSteps } from './stepState';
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
  settings: { minutes: 20, board: 'wood', sound: true, haptics: true, coords: true, autoQueen: false, confirmMove: false, readAloud: false, textSize: 'phone', theme: 'dark', coach: null, time: 'none', pieces: 'wood', look: 2, bot: '',
      aids: { bar: false, suggest: false, threats: false, feedback: false },
      studyAids: { bar: true, suggest: true, threats: true, feedback: true } },
  days: {},
  lessons: {},
  begun: {},
  paused: {},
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
  if (p.steps !== undefined) data.profile.steps = cleanSteps(p.steps);
  // Settings saved before the wood look: whoever still has the old defaults never chose.
  if (p.settings && !p.settings.look && p.settings.board === 'moss') data.profile.settings.board = 'wood';
  // Sets that are no longer here, Staunty among them, in old profiles and old backups alike.
  if (!['wood', 'cburnett'].includes(data.profile.settings.pieces)) data.profile.settings.pieces = 'wood';
  // Progress from before the puzzle trail counts towards it, once: after that the points are stored.
  const earned = p.pathPoints === undefined ? seedPathPoints(data.log) : 0;
  if (earned) data.profile.pathPoints = earned;
  // Daily puzzles solved before they were kept by date.
  const dailies = p.dailies ?? seedDailies(data.log, p.daily);
  if (dailies) data.profile.dailies = dailies;
  // Profiles from before the roadmap start at the stage their puzzle Elo has reached.
  if (data.profile.onboarded && !data.profile.roadmapStart) data.profile.roadmapStart = levelFor(data.profile.elo.puzzle);
  if (data.profile.onboarded && !data.profile.tc) data.profile.tc = seedRatings(data.profile);
  // Once: until version 11 the weaker bots played hundreds of points below their number, so ratings won
  // against them read too high. The numbers stay; they are only made unsure enough to settle again soon.
  const q = data.profile;
  if (q.onboarded && (q.ratingsVersion ?? 0) < 11) {
    // A missing deviation already counts as 200.
    const timed = Object.values(q.tc ?? {}).filter((r) => r.n > 0);
    if (q.count.play && q.rd !== undefined) q.rd = Math.max(q.rd, RD_START);
    for (const r of timed) if (r.rd !== undefined) r.rd = Math.max(r.rd, RD_START);
    if (q.count.play || timed.length) q.botsNote = true;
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
  /** Makes this the copy in use. Any that claimed before can no longer write. */
  claim?(): Promise<void>;
  /** False once another copy has claimed since. */
  mine?(): Promise<boolean>;
  /** False: another copy has claimed since, and nothing was written. */
  write(ops: Op[]): Promise<boolean | void>;
  replace(data: AppData): Promise<boolean | void>;
}

const STORES = ['kv', 'log', 'cards', 'games'] as const;

export function idbBackend(name = 'chess-coach', id = ME): Backend {
  /** Until a claim or a write has gone through, there is nothing to have lost. */
  let claimed = false;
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
  /** The owner's name is one more record beside the profile. Read in the transaction that writes. */
  const still = (owner: unknown) => !claimed || owner === undefined || owner === id;
  const change = (jobs: (tx: ReturnType<IDBPDatabase['transaction']>) => Promise<unknown>[]) => use(async (d) => {
    // One transaction: everything lands or nothing does, and no other copy can claim in the middle.
    const tx = d.transaction([...STORES], 'readwrite');
    if (!still(await tx.objectStore('kv').get('owner'))) { await tx.done; return false; }
    await Promise.all([...jobs(tx), tx.objectStore('kv').put(id, 'owner'), tx.done]);
    claimed = true;
    return true;
  });
  return {
    claim: async () => {
      try {
        await use(async (d) => void (await d.put('kv', id, 'owner')));
        claimed = true;
      } finally {
        // Only after the database has it, so that whoever hears of this and asks gets the new answer.
        claimLocal(id);
      }
    },
    mine: () => use(async (d) => {
      const yes = still(await d.get('kv', 'owner'));
      // Without a claim of its own this copy has no business putting its name there.
      if (yes && claimed) claimLocal(id);
      return yes;
    }),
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
    write: (ops) => change((tx) => ops.map((op) => put(tx, op))),
    replace: (data) => change((tx) => [...STORES.map((s) => (tx.objectStore(s) as unknown as { clear(): Promise<unknown> }).clear()), ...allOps(data).map((op) => put(tx, op))]),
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

export interface Disk { saved: { data: AppData; schema: number } | null; owner?: symbol }

/** Two of these on one disk are two copies of the app, for tests. */
export function memoryBackend(disk: Disk = { saved: null }): Backend {
  const id = Symbol();
  let claimed = false;
  const still = () => !claimed || disk.owner === undefined || disk.owner === id;
  const take = () => { disk.owner = id; claimed = true; };
  return {
    async claim() { take(); },
    async mine() { return still(); },
    async load() { return disk.saved && structuredClone(disk.saved); },
    async write(ops) {
      if (!still()) return false;
      take();
      const saved = (disk.saved ??= { data: emptyData(), schema: SCHEMA });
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
      return true;
    },
    async replace(data) {
      if (!still()) return false;
      take();
      disk.saved = { data: structuredClone(data), schema: SCHEMA };
      return true;
    },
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
  /** Another copy of the app was opened after this one. This one writes nothing more until it is loaded again. */
  elsewhere = false;
  /** Writes that failed, to go again with the next one. */
  private unsaved: Op[] = [];

  constructor(private backend: Backend) {}

  async init() {
    // Before reading, so that nothing another copy saves can arrive after what is read here. A claim that
    // fails is not a reason to stop: the first write makes it instead.
    await this.backend.claim?.().catch(() => {});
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

  /** Asks the database whether another copy has taken over. Safe to call at any time. */
  async check() {
    if (this.elsewhere) return;
    // A database that does not answer says nothing either way.
    if (await this.backend.mine?.().catch(() => true) === false) this.lose();
  }

  private lose() {
    this.elsewhere = true;
    this.unsaved = [];
    this.error = null;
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
    data.profile.savedAt = Date.now();
    ops.push({ s: 'kv', key: 'schema', value: SCHEMA }, { s: 'kv', key: 'profile', value: data.profile });
    if (touchedCurrent) ops.push({ s: 'kv', key: 'current', value: data.current });
    if (touchedStudies) ops.push({ s: 'kv', key: 'studies', value: data.studies });
    const snapshot = structuredClone(ops);
    this.emit();
    return this.enqueue(async () => {
      if (this.elsewhere) return;
      const all = [...this.unsaved, ...snapshot];
      try {
        if (await this.backend.write(all) === false) return this.lose();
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
      if (this.elsewhere || await this.backend.replace(structuredClone(data)) === false) {
        if (!this.elsewhere) this.lose();
        throw new Error('Chess Coach is open somewhere else.');
      }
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
      this.error = `Progress is not being saved on this device. Save a file from the Backup page. ${e.message}`;
      this.emit();
    });
    return this.queue;
  }
}
