/**
 * The big pools of short pieces, public/data/<dir>: an index and files of 500 in the order they are to
 * be told, best first. One file of each is in use at a time and the next is fetched ahead (the service
 * worker keeps what it has seen, so that much works offline). Which have been heard is one bit per id,
 * a bitmap for each pool. Another pool is one more line here (and in vite.config.ts).
 */
export const POOLS = [
  { key: 'f', dir: 'facts', kind: 'true' },
  { key: 't', dir: 'theories', kind: 'theory' },
] as const;
export type Pool = (typeof POOLS)[number];
export type PoolKey = Pool['key'];
/** The pool an entry key such as "t.41" points into. */
export const poolOf = (key: string): Pool | undefined => POOLS.find((p) => key.startsWith(`${p.key}.`));

export interface PoolItem { id: number; text: string; topic: string; page: string }

/** Ids above this are ignored, so that a bad file cannot swell the profile. */
const MAX_ID = 200_000;
/** The most base64 the bitmap can take. */
export const MAX_BITS = Math.ceil(Math.ceil(MAX_ID / 8) / 3) * 4;

const bytes = (bits: string) => Uint8Array.from(atob(bits), (c) => c.charCodeAt(0));

export function heardIds(bits = '') {
  const b = bytes(bits);
  return (id: number) => ((b[id >> 3] ?? 0) & (1 << (id & 7))) !== 0;
}

export function withId(bits = '', id: number): string {
  if (!Number.isInteger(id) || id < 0 || id >= MAX_ID) return bits;
  const old = bytes(bits);
  const next = new Uint8Array(Math.max(old.length, (id >> 3) + 1));
  next.set(old);
  next[id >> 3]! |= 1 << (id & 7);
  let raw = '';
  for (let i = 0; i < next.length; i += 8192) raw += String.fromCharCode(...next.subarray(i, i + 8192));
  return btoa(raw);
}

/** `path` is "<dir>/<file>". */
type Get = (path: string) => Promise<unknown>;
const web: Get = async (path) => {
  const r = await fetch(`${import.meta.env.BASE_URL}data/${path}`);
  if (!r.ok) throw new Error(`${path} ${r.status}`);
  return r.json();
};

const usable = (f: unknown): f is PoolItem => {
  const x = f as Partial<PoolItem> | null;
  return !!x && Number.isInteger(x.id) && x.id! >= 0 && x.id! < MAX_ID && typeof x.text === 'string' && typeof x.topic === 'string';
};

/** Each pool's index and the last few files read: never a whole pool. */
const cache = new Map<string, Promise<unknown>>();
function read(path: string, get: Get) {
  let found = cache.get(path);
  if (!found) {
    found = get(path);
    cache.set(path, found);
    found.catch(() => cache.delete(path));
    const dir = path.slice(0, path.indexOf('/') + 1);
    const files = [...cache.keys()].filter((k) => k.startsWith(dir) && !k.endsWith('index.json'));
    if (files.length > 3) cache.delete(files[0]!);
  }
  return found;
}
export const forgetPool = () => cache.clear();

export interface Loaded {
  items: PoolItem[];
  /** Where to start looking next time: the index's version and the file's place in it. */
  at?: string;
  /** Everything in the pool has been heard: these are from the front again, and the caller forgets what was heard. */
  exhausted: boolean;
}

/**
 * The first file, in serving order, with something unheard in it. `files` in the index is either the
 * names or how many there are, numbered from 0 or from 1. Offline with nothing kept, it comes back empty.
 */
export async function loadPool(dir: string, bits: string | undefined, at: string | undefined, get: Get = web): Promise<Loaded> {
  const none: Loaded = { items: [], at, exhausted: false };
  let index: { version?: unknown; files?: unknown };
  try { index = (await read(`${dir}/index.json`, get)) as typeof index; } catch { return none; }
  const counted = typeof index?.files === 'number';
  const names = Array.isArray(index?.files) ? index.files.map((f) => (typeof f === 'number' ? `${f}.json` : String(f).replace(/^.*\//, '')))
    : counted ? Array.from({ length: (index.files as number) + 1 }, (_, i) => `${i}.json`) : [];
  const [version, place] = (at ?? '').split(':');
  // A new pool may be in a new order, so it is searched from the front.
  const start = version === String(index?.version) ? Number(place) % names.length || 0 : 0;
  const heard = heardIds(bits);
  for (let k = 0; k < names.length; k++) {
    const i = (start + k) % names.length;
    let list: unknown;
    try { list = await read(`${dir}/${names[i]!}`, get); } catch {
      // With only a count, there is no file at one end. Anywhere else this is being offline: keep the order.
      if (counted && (i === 0 || i === names.length - 1)) continue;
      return none;
    }
    const items = Array.isArray(list) ? list.filter(usable) : [];
    if (!items.some((f) => !heard(f.id))) continue;
    const next = names[i + 1];
    if (next) read(`${dir}/${next}`, get).catch(() => {});
    return { items, at: `${index.version}:${i}`, exhausted: false };
  }
  // Nothing unheard anywhere. The next round runs in serving order again, so what was told longest ago
  // comes back first, as near as one bit an id can say. Nothing repeats until this round is done too.
  if (bits === undefined) return none;
  const again = await loadPool(dir, undefined, undefined, get);
  return again.items.length ? { ...again, exhausted: true } : none;
}
