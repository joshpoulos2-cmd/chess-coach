// "Learn every move": the track files, loaded when first needed, and where you are in each.
import { heldPuzzle } from './rating';
import { levelFor } from './elo';
import type { Profile } from './types';

export type TrackMove = { u: string; why: string; r?: never } | { r: string; say?: string; u?: never };
export type TrackBite =
  | { k: 'show'; fen: string; text: string; arrows?: string[]; marks?: string[] }
  | { k: 'line'; fen: string; ask: string; moves: TrackMove[] }
  | { k: 'move'; fen: string; ask: string; best: string[]; hint?: string; why: string }
  | { k: 'choice'; fen: string; ask: string; options: string[]; answer: number; why: string }
  | { k: 'tap'; fen: string; ask: string; squares: string[]; why: string }
  | { k: 'play'; fen: string; goal: 'win' | 'draw'; maxMoves: number; ask: string };
export interface TrackUnit { id: string; title: string; can: string; lesson?: string; bites: TrackBite[] }
export interface Section { id: string; title: string; level: number; units: TrackUnit[] }
export interface Track { id: string; name: string; blurb: string; sections: Section[] }

/** The six tracks in the order shown, with the puzzle drawing each one borrows. */
export const TRACKS = [
  { id: 'tactics', name: 'Tactics', icon: 'fork' },
  { id: 'calculation', name: 'Calculation', icon: 'mateIn3' },
  { id: 'middlegame', name: 'Middlegame', icon: 'middlegame' },
  { id: 'strategy', name: 'Strategy', icon: 'advancedPawn' },
  { id: 'attack', name: 'Attack and defence', icon: 'kingsideAttack' },
  { id: 'endgames', name: 'Endgames', icon: 'pawnEndgame' },
] as const;

export const trackName = (id: string) => TRACKS.find((t) => t.id === id)?.name ?? 'Lesson';
export const trackIcon = (id: string) => TRACKS.find((t) => t.id === id)?.icon ?? 'opening';

/**
 * Puts the files together, keyed by file name. Further files, such as endgames2 and endgames3, add their
 * sections to the first. Sections run from easy to hard.
 */
export function assemble(files: Record<string, unknown>): Track[] {
  type File = Partial<Track> | Section[] | undefined;
  return TRACKS.flatMap(({ id, name }) => {
    const main = files[id] as Partial<Track> | undefined;
    const extras = [2, 3].map((n) => files[`${id}${n}`] as File);
    const sections = [...(main?.sections ?? []), ...extras.flatMap((x) => (Array.isArray(x) ? x : x?.sections) ?? [])]
      .filter((s) => s?.units?.length)
      .sort((a, b) => a.level - b.level);
    return sections.length ? [{ id, name: main?.name ?? name, blurb: main?.blurb ?? '', sections }] : [];
  });
}

const files = import.meta.glob<{ default: unknown }>('../../content/tracks/*.mjs');
let loaded: Track[] = [];
let loading: Promise<Track[]> | null = null;

/** Whatever has arrived so far; empty until loadTracks() resolves. */
export const loadedTracks = () => loaded;

export function loadTracks(): Promise<Track[]> {
  return (loading ??= Promise.allSettled(Object.entries(files).map(async ([path, load]) =>
    [path.replace(/^.*\/|\.mjs$/g, ''), (await load()).default] as const,
  )).then((results) => {
    // A file that fails to arrive is tried again next time; the others still work.
    if (results.some((r) => r.status === 'rejected')) loading = null;
    return (loaded = assemble(Object.fromEntries(results.flatMap((r) => (r.status === 'fulfilled' ? [r.value] : [])))));
  }));
}

export interface Placed { unit: TrackUnit; section: Section; n: number }

const flat = new WeakMap<Track, Placed[]>();
export function unitsIn(track: Track): Placed[] {
  let found = flat.get(track);
  if (!found) {
    let n = 0;
    flat.set(track, found = track.sections.flatMap((section) => section.units.map((unit) => ({ unit, section, n: n++ }))));
  }
  return found;
}

export function findUnit(tracks: Track[], unitId: string): (Placed & { track: Track }) | null {
  for (const track of tracks) {
    const at = unitsIn(track).find((u) => u.unit.id === unitId);
    if (at) return { ...at, track };
  }
  return null;
}

/** Crowns live with the opening path's, under their own prefix. */
export const crownKey = (unitId: string) => `t:${unitId}`;
export const unitCrowns = (p: Profile, unitId: string) => p.units?.[crownKey(unitId)]?.c ?? 0;
export const doneIn = (p: Profile, track: Track) => unitsIn(track).filter((u) => unitCrowns(p, u.unit.id) > 0).length;

/** Where someone of your Elo starts: the first unit at your level, or the hardest there is. */
export function startOf(p: Profile, track: Track): number {
  const all = unitsIn(track);
  const level = Math.min(levelFor(heldPuzzle(p)), Math.max(...all.map((u) => u.section.level)));
  return Math.max(0, all.findIndex((u) => u.section.level >= level));
}

/** The next unit to learn: from your starting point on, then whatever was skipped. */
export function currentIn(p: Profile, track: Track): Placed | null {
  const all = unitsIn(track);
  const start = startOf(p, track);
  return [...all.slice(start), ...all.slice(0, start)].find((u) => unitCrowns(p, u.unit.id) === 0) ?? null;
}

/** Units open in order. Each section's first is always open, so you can look ahead. */
export function openIn(p: Profile, track: Track, n: number): boolean {
  const all = unitsIn(track);
  const at = all[n]!;
  return at.section.units[0] === at.unit || unitCrowns(p, at.unit.id) > 0 || unitCrowns(p, all[n - 1]!.unit.id) > 0
    || currentIn(p, track)?.n === n;
}
