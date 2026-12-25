import { Chess } from 'chess.js';
import { replay, tryMove } from './chess';
import { fetchPuzzle } from './puzzleData';
import type { AppData, Game, Puzzle } from './types';
import { pick, shuffle } from './vision';
import { yours } from './yours';

/** Real positions for the trainers: your own games, the puzzle set and a file of checked values. */

/** [fen, value in centipawns for White, the engine's move] */
export type EvalRow = [string, number, string];
let evals: Promise<EvalRow[]> | null = null;
export function loadEvals(): Promise<EvalRow[]> {
  evals ??= fetch(`${import.meta.env.BASE_URL}data/evals.json`).then((r) => {
    if (!r.ok) throw new Error('The position file is missing. Reconnect once and reload.');
    return r.json() as Promise<EvalRow[]>;
  }).catch((e) => { evals = null; throw e; });
  return evals;
}

export interface Found { fen: string; /** Where it came from, shown to the reader. */ from: string }

const opponent = (g: Game) => (g.userColor === 'white' ? g.black : g.white);
const dated = (g: Game) => new Date(g.t).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' });

/** Positions from your games where it was your move. */
export function ownPositions(games: AppData['games'], rng: () => number = Math.random): Found[] {
  const out: Found[] = [];
  for (const g of shuffle(Object.values(games).filter(yours), rng).slice(0, 8)) {
    const { fens } = replay(g.startFen, g.moves);
    const mine = fens.filter((f, i) => i >= 8 && i < fens.length - 1 && f.split(' ')[1] === g.userColor[0]);
    for (const fen of shuffle(mine, rng).slice(0, 4)) out.push({ fen, from: `Your game against ${opponent(g)}, ${dated(g)}` });
  }
  return shuffle(out, rng);
}

export async function puzzleNear(elo: number, seen: Set<string>, rng?: () => number): Promise<Puzzle> {
  const p = await fetchPuzzle({ target: elo, seen, ...(rng ? { rng } : {}) });
  seen.add(p.id);
  return p;
}

/** The position the solver faces: after the opponent's first move. */
export function solvingFen(p: Puzzle): string {
  const c = new Chess(p.fen);
  tryMove(c, p.moves[0]!);
  return c.fen();
}

/** `n` positions that satisfy `ok`, mixing your own games with puzzle positions. */
export async function collect(
  data: AppData, n: number, ok: (fen: string) => boolean, rng: () => number = Math.random,
): Promise<Found[]> {
  const out: Found[] = [];
  const used = new Set<string>();
  const add = (f: Found) => {
    if (out.length >= n || used.has(f.fen) || !ok(f.fen)) return false;
    used.add(f.fen);
    out.push(f);
    return true;
  };
  let mine = 0;
  for (const f of ownPositions(data.games, rng).slice(0, 12)) if (mine < n / 2 && add(f)) mine++;
  const seen = new Set<string>();
  for (let i = 0; out.length < n && i < 60; i++) add({ fen: solvingFen(await puzzleNear(data.profile.elo.puzzle, seen)), from: 'From a puzzle game' });
  if (!out.length) throw new Error('No suitable positions were found. Try again.');
  return shuffle(out, rng);
}

export interface Holdout { fen: string; from: string; /** Your side. */ side: 'w' | 'b'; /** Starting value from your side. */ cp: number }

/** Value ranges, from your side, for each level of the two play-out trainers. */
export const CONVERT_RANGE: [number, number][] = [[500, 2000], [500, 2000], [350, 900], [220, 500], [220, 380]];
export const DEFEND_RANGE: [number, number][] = [[-170, -90], [-260, -130], [-380, -220], [-600, -300], [-900, -350]];

/** Positions from your reviewed games in the range, then from the checked file. */
export function holdouts(data: AppData, rows: EvalRow[], range: [number, number], rng: () => number = Math.random): Holdout | null {
  const [lo, hi] = range;
  const own: Holdout[] = [];
  for (const g of Object.values(data.games)) {
    if (!g.review || !yours(g)) continue;
    const side = g.userColor[0] as 'w' | 'b';
    const { fens } = replay(g.startFen, g.moves);
    const first = fens.findIndex((f, i) => {
      const e = g.review!.evals[i];
      if (!e || e.mate !== null || i < 8 || f.split(' ')[1] !== side) return false;
      const cp = side === 'w' ? e.cp : -e.cp;
      return cp >= lo && cp <= hi && !new Chess(f).isGameOver();
    });
    if (first < 0) continue;
    const cp = g.review.evals[first]!.cp * (side === 'w' ? 1 : -1);
    own.push({ fen: fens[first]!, side, cp, from: `Your game against ${opponent(g)}, ${dated(g)}` });
  }
  // Your games first, but not the same few for ever.
  if (own.length && rng() < 0.75) return pick(own, rng);
  const fits = rows.flatMap((r): Holdout[] => {
    const side = r[0].split(' ')[1] as 'w' | 'b';
    const cp = side === 'w' ? r[1] : -r[1];
    return cp >= lo && cp <= hi ? [{ fen: r[0], side, cp, from: 'From a real game position' }] : [];
  });
  return fits.length ? pick(fits, rng) : own.length ? pick(own, rng) : null;
}
