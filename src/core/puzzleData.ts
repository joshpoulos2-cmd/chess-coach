import { bandsFor, selectPuzzle, type SelectOptions } from './select';
import type { Puzzle } from './types';

export interface PuzzleIndex { themes: string[]; bands: [number, number][]; /** Themes that actually have puzzles. */ available: string[] }
type Raw = [string, string, string, number, number[]];

const url = (name: string) => `${import.meta.env.BASE_URL}data/puzzles/${name}`;
let indexCache: Promise<PuzzleIndex> | null = null;
const bandCache = new Map<number, Promise<Puzzle[]>>();

async function json<T>(path: string): Promise<T> {
  const r = await fetch(path);
  if (!r.ok) throw new Error('Puzzle files are missing. Reconnect once and reload.');
  return r.json() as Promise<T>;
}

export function loadIndex(): Promise<PuzzleIndex> {
  indexCache ??= json<PuzzleIndex>(url('index.json')).then((i) => ({ ...i, available: availableThemes(i.themes) })).catch((e) => { indexCache = null; throw e; });
  return indexCache;
}

async function loadBand(band: number): Promise<Puzzle[]> {
  const { themes } = await loadIndex();
  let p = bandCache.get(band);
  if (!p) {
    p = json<Raw[]>(url(`${band}.json`)).then((rows) =>
      rows.map(([id, fen, moves, rating, t]) => ({ id, fen, moves: moves.split(' '), rating, themes: t.map((i) => themes[i]!) })),
    );
    p.catch(() => bandCache.delete(band));
    bandCache.set(band, p);
  }
  return p;
}

/** Listed in the index but with no puzzles in the data set. */
const EMPTY_THEMES = new Set(['removeTheDefender']);
export const availableThemes = (themes: string[]) => themes.filter((t) => !EMPTY_THEMES.has(t));

/**
 * Loads rating bands around the target and widens until something matches,
 * so a thin band (the lowest ratings) hands over to the ones above it.
 */
export async function findPuzzle(
  bands: number[], load: (band: number) => Promise<Puzzle[]>, opts: Omit<SelectOptions, 'width'>,
): Promise<Puzzle | null> {
  for (const width of [100, 200, 400, 800, 1600, 4000]) {
    const pool = (await Promise.all(bandsFor(bands, opts.target, width).map(load))).flat();
    const found = selectPuzzle(pool, { ...opts, width });
    if (found) return found;
  }
  return null;
}

/** Every puzzle in the bands within `width` of a rating. */
export async function puzzlesNear(target: number, width: number): Promise<Puzzle[]> {
  const { bands } = await loadIndex();
  return (await Promise.all(bandsFor(bands.map((b) => b[0]), target, width).map(loadBand))).flat();
}

/** The puzzle a given fraction of the way through one rating band. */
export async function puzzleAt(band: number, fraction: number): Promise<Puzzle | null> {
  const list = await loadBand(band);
  return list[Math.floor(fraction * list.length)] ?? null;
}

/** A puzzle you have met before, found again in the file for its rating. */
export async function puzzleById(id: string, rating: number): Promise<Puzzle | null> {
  const { bands } = await loadIndex();
  const floors = bands.map((b) => b[0]);
  const band = [...floors].reverse().find((b) => rating >= b) ?? floors[0]!;
  return (await loadBand(band)).find((p) => p.id === id) ?? null;
}

export async function fetchPuzzle(opts: Omit<SelectOptions, 'width'>): Promise<Puzzle> {
  const { bands } = await loadIndex();
  const list = bands.map((b) => b[0]);
  // If every puzzle of a theme has been seen, repeat one rather than stop.
  const found = (await findPuzzle(list, loadBand, opts)) ?? (await findPuzzle(list, loadBand, { ...opts, seen: new Set() }));
  if (!found) throw new Error('No puzzles are available for this choice.');
  return found;
}
