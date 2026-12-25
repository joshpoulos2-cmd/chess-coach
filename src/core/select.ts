import type { Profile, Puzzle } from './types';

export const targetRating = (elo: number) => elo - 75;
const BROAD = new Set(['middlegame', 'endgame']);

export interface SelectOptions {
  target: number;
  width: number;
  seen: Set<string>;
  themes?: string[];
  /** The side the solver plays: the opposite of who moves first in the FEN. */
  side?: 'any' | 'white' | 'black';
  rng?: () => number;
}

export function bandsFor(bands: number[], target: number, width: number): number[] {
  const sorted = [...bands].sort((a, b) => a - b);
  return sorted.filter((b, i) => {
    const lo = i === 0 ? -Infinity : b;
    const hi = i === sorted.length - 1 ? Infinity : b + 99;
    return hi >= target - width && lo <= target + width;
  });
}

export function selectPuzzle(pool: Puzzle[], o: SelectOptions): Puzzle | null {
  const rng = o.rng ?? Math.random;
  const ok = pool.filter(
    (p) => Math.abs(p.rating - o.target) <= o.width && !o.seen.has(p.id) &&
      (!o.side || o.side === 'any' || (p.fen.split(' ')[1] === 'b') === (o.side === 'white')) &&
      (!o.themes || p.themes.some((t) => o.themes!.includes(t))),
  );
  return ok.length ? ok[Math.floor(rng() * ok.length)]! : null;
}

/** Themes to drill: rated below overall with 5+ attempts, else the least practised. */
export function weakThemes(p: Profile, all: string[]): string[] {
  const names = all.filter((t) => !BROAD.has(t));
  const weak = names
    .filter((t) => (p.themes[t]?.n ?? 0) >= 5 && p.themes[t]!.elo < p.elo.puzzle)
    .sort((a, b) => p.themes[a]!.elo - p.themes[b]!.elo);
  if (weak.length) return weak.slice(0, 3);
  return [...names].sort((a, b) => (p.themes[a]?.n ?? 0) - (p.themes[b]?.n ?? 0)).slice(0, 6);
}

/** 60% weakness theme, 40% mixed (undefined). */
export function pickTheme(p: Profile, all: string[], rng: () => number = Math.random): string | undefined {
  if (rng() >= 0.6) return undefined;
  const weak = weakThemes(p, all);
  return weak[Math.floor(rng() * weak.length)];
}
