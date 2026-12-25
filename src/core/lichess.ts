import { openDB, type IDBPDatabase } from 'idb';

/**
 * Plain, polite reads from the free Lichess lookup services: cached on this device, one request at a
 * time and at most one a second, and a full minute of silence after being told to slow down.
 */
export type Why = 'offline' | 'limited' | 'failed';
export type Lookup<T> = { ok: true; data: T } | { ok: false; why: Why };

interface Entry { key: string; t: number; body: string }
export interface Cache {
  get(key: string): Promise<Entry | undefined>;
  put(e: Entry): Promise<void>;
}

export const CACHE_CAP = 500;

/** Its own database, so lookups never touch progress or backups. */
export function idbCache(name = 'chess-coach-lookups'): Cache {
  let db: Promise<IDBPDatabase> | null = null;
  const open = () => (db ??= openDB(name, 1, { upgrade(d) { d.createObjectStore('replies', { keyPath: 'key' }).createIndex('t', 't'); } }));
  return {
    get: async (key) => (await open()).get('replies', key),
    put: async (e) => {
      const tx = (await open()).transaction('replies', 'readwrite');
      await tx.store.put(e);
      let extra = (await tx.store.count()) - CACHE_CAP;
      for (let c = extra > 0 ? await tx.store.index('t').openCursor() : null; c && extra > 0; extra--, c = await c.continue()) await c.delete();
      await tx.done;
    },
  };
}

interface Deps {
  fetch: typeof fetch; cache: Cache; online: () => boolean; now?: () => number;
  timeoutMs?: number; gapMs?: number; cooldownMs?: number;
}

export interface GetOptions {
  signal?: AbortSignal;
  /** How long a saved reply counts as current. An older one is still used if the network fails. */
  maxAge?: number;
}

const aborted = () => new DOMException('Cancelled', 'AbortError');

export function createLichess({ fetch: request, cache, online, now = Date.now, timeoutMs = 6000, gapMs = 1000, cooldownMs = 60_000 }: Deps) {
  let blockedUntil = 0;
  let lastStart = -Infinity;
  let queue: Promise<unknown> = Promise.resolve();

  async function send(url: string, signal?: AbortSignal): Promise<Lookup<string>> {
    if (signal?.aborted) throw aborted();
    if (!online()) return { ok: false, why: 'offline' };
    if (now() < blockedUntil) return { ok: false, why: 'limited' };
    const wait = lastStart + gapMs - now();
    if (wait > 0) await new Promise((r) => setTimeout(r, wait));
    if (signal?.aborted) throw aborted();
    lastStart = now();
    const stop = new AbortController();
    const cancel = () => stop.abort();
    signal?.addEventListener('abort', cancel);
    const timer = setTimeout(cancel, timeoutMs);
    try {
      // No cookies and no referrer: nothing that says who is asking.
      const res = await request(url, { signal: stop.signal, credentials: 'omit', referrerPolicy: 'no-referrer' });
      if (res.status === 429) {
        blockedUntil = now() + cooldownMs;
        return { ok: false, why: 'limited' };
      }
      if (!res.ok) return { ok: false, why: 'failed' };
      return { ok: true, data: await res.text() };
    } catch {
      if (signal?.aborted) throw aborted();
      return { ok: false, why: online() ? 'failed' : 'offline' };
    } finally {
      clearTimeout(timer);
      signal?.removeEventListener('abort', cancel);
    }
  }

  /** `parse` returns null for a reply it cannot use, which is then not saved. Throws only if cancelled. */
  async function get<T>(url: string, parse: (body: string) => T | null, { signal, maxAge = Infinity }: GetOptions = {}): Promise<Lookup<T>> {
    const read = (body: string) => { try { return parse(body); } catch { return null; } };
    const saved = await cache.get(url).catch(() => undefined);
    const old = saved ? read(saved.body) : null;
    if (saved && old !== null && now() - saved.t < maxAge) return { ok: true, data: old };
    const turn = queue.then(() => send(url, signal));
    queue = turn.catch(() => {});
    const res = await turn;
    if (res.ok) {
      const data = read(res.data);
      if (data !== null) {
        void cache.put({ key: url, t: now(), body: res.data }).catch(() => {});
        return { ok: true, data };
      }
    }
    if (old !== null) return { ok: true, data: old };
    return res.ok ? { ok: false, why: 'failed' } : res;
  }

  return { get };
}

export type Lichess = ReturnType<typeof createLichess>;

let shared: Lichess | null = null;
export const lichess = () => (shared ??= createLichess({
  fetch: (...a) => fetch(...a), cache: idbCache(), online: () => navigator.onLine,
}));
