/**
 * What each unit teaches, in words (content/intros, loaded with the tracks). Words that are missing or
 * half written are simply not there, and the unit then starts without them.
 */
import type { Unit } from './path';

export interface Intro {
  idea: string; why: string; spot: string[]; slip: string; keep: string;
  /** Opening units: what the line this unit teaches is about. */
  line?: string;
  /** A later unit of an opening: the line comes first and the opening's own words are kept short. */
  later?: boolean;
}

const files = import.meta.glob<{ default: unknown }>('../../content/intros/*.mjs');

export interface Intros { units: Record<string, unknown>; openings: Record<string, unknown> }

type Obj = Record<string, unknown>;
const isObj = (v: unknown): v is Obj => typeof v === 'object' && v !== null && !Array.isArray(v);
const str = (v: unknown): v is string => typeof v === 'string' && !!v.trim();

export function readIntro(v: unknown): Intro | null {
  if (!isObj(v) || !str(v.idea) || !str(v.why) || !str(v.slip) || !str(v.keep)) return null;
  const spot = (Array.isArray(v.spot) ? v.spot : [v.spot]).filter(str);
  return spot.length ? { idea: v.idea, why: v.why, spot, slip: v.slip, keep: v.keep } : null;
}

export const unitIntro = (all: Intros, unitId: string) => readIntro(all.units[unitId]);

/** The opening's words, with those of the line this unit teaches. */
export function openingIntro(all: Intros, unit: Pick<Unit, 'openingId' | 'line' | 'n'>): Intro | null {
  const words = all.openings[unit.openingId];
  const found = readIntro(words);
  if (!found || !isObj(words)) return found;
  const line = isObj(words.lines) ? words.lines[String(unit.line)] : undefined;
  return str(line) ? { ...found, line, ...(unit.n > 0 ? { later: true } : {}) } : found;
}

let loaded: Intros | null = null;
let loading: Promise<Intros> | null = null;
export const loadedIntros = () => loaded;

/** Never fails: a file that does not arrive is left out, and tried again next time. */
export function loadIntros(): Promise<Intros> {
  return (loading ??= Promise.allSettled(Object.entries(files).map(async ([path, load]) =>
    [path.replace(/^.*\/|\.mjs$/g, ''), (await load()).default] as const,
  )).then((results) => {
    const all: Intros = { units: {}, openings: {} };
    for (const r of results) {
      if (r.status === 'rejected') { loading = null; continue; }
      const [name, words] = r.value;
      if (isObj(words)) Object.assign(name === 'openings' ? all.openings : all.units, words);
    }
    if (loading) loaded = all;
    return all;
  }));
}
