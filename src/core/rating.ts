import type { Category } from './clock';
import { clampElo } from './elo';
import type { Profile, Rated } from './types';

export const RD_START = 200;
/** Where a puzzle rating starts: not known at all. */
export const RD_NEW = 350;
/** A new player's Play rating. Unsure, but one early loss to an equal bot costs about 120, not 175. */
export const RD_PLAY_NEW = 250;
/** After you set your ratings yourself: still unsure, so a number set too low is left behind quickly. */
export const RD_RESET = 300;
/** Everyone starts here. */
export const START_ELO = 800;
export const RATINGS_VERSION = 10;
/** Puzzle difficulties are measured on many solvers, but not exactly. */
const PUZZLE_RD = 70;
export const THEMED_NOTE = 'Themed practice does not change your rating, because you know what to look for.';
export const RD_FLOOR = 45;
/** Below this the rating is shown on its own, without a range. */
export const RD_SETTLED = 60;
/** Uncertainty regrown per day idle: from the floor to about 100 in two months. */
const C2 = (100 ** 2 - RD_FLOOR ** 2) / 60;
/** The bots are calibrated, so their own uncertainty is small. */
const OPPONENT_RD = 30;
const Q = Math.LN10 / 400;

/** Idle time widens the deviation up to the cap, and never narrows one that is already wider. */
export const idleRd = (rd: number, last: number | undefined, now: number, cap = RD_START) =>
  Math.max(rd, Math.min(cap, Math.sqrt(rd * rd + C2 * Math.max(0, last === undefined ? 0 : (now - last) / 86_400_000))));

/** One game of Glicko: rating plus deviation, no volatility. */
export function glicko(rating: number, rd: number, opponent: number, score: number, opponentRd = OPPONENT_RD) {
  const g = 1 / Math.sqrt(1 + (3 * Q * Q * opponentRd ** 2) / Math.PI ** 2);
  const e = 1 / (1 + 10 ** ((-g * (rating - opponent)) / 400));
  const precision = 1 / (rd * rd) + Q * Q * g * g * e * (1 - e);
  return {
    rating: clampElo(rating + (Q / precision) * g * (score - e)),
    rd: Math.max(RD_FLOOR, Math.sqrt(1 / precision)),
  };
}

export const ratingOf = (p: Profile, cat: Category): Rated =>
  cat === 'none'
    ? { elo: p.elo.play, n: p.count.play, rd: p.rd, t: p.ratedAt }
    : p.tc?.[cat] ?? { elo: p.elo.play, n: 0 };

/** Each clock category starts from the untimed play rating, and is as unsure as a new one. */
export function seedRatings(p: Profile): NonNullable<Profile['tc']> {
  const one = (): Rated => ({ elo: p.elo.play, n: 0, ...(p.rd !== undefined && p.rd > RD_START ? { rd: p.rd } : {}) });
  return { bullet: one(), blitz: one(), rapid: one() };
}

interface Estimate { elo: number; rd: number; t?: number }

/** One untold puzzle: the same step as a game, with the puzzle as the opponent. */
export function puzzleStep(s: Estimate, puzzle: number, score: number, now: number): Required<Estimate> {
  const next = glicko(s.elo, idleRd(s.rd, s.t, now, RD_NEW), puzzle, score, PUZZLE_RD);
  return { elo: next.rating, rd: next.rd, t: now };
}

export const puzzleRated = (p: Profile): Rated =>
  ({ elo: p.elo.puzzle, n: p.count.puzzle, rd: p.puzzleRd ?? RD_NEW, t: p.puzzleAt });

export function applyPuzzleResult(p: Profile, puzzle: number, score: number, now = Date.now()) {
  const next = puzzleStep({ elo: p.elo.puzzle, rd: p.puzzleRd ?? RD_NEW, t: p.puzzleAt }, puzzle, score, now);
  p.elo.puzzle = next.elo;
  p.puzzleRd = next.rd;
  p.puzzleAt = now;
  p.count.puzzle++;
}

/** For ratings earned before deviations were stored: as sure as that many even puzzles would make it. */
export function rdAfter(puzzles: number) {
  let rd = RD_NEW;
  for (let i = 0; i < puzzles && rd > RD_FLOOR; i++) rd = glicko(1000, rd, 1000, 0.5, PUZZLE_RD).rd;
  return rd;
}

/**
 * Sets every rating to one number, at your request. The old ones are kept, and nothing else you have
 * done changes. Your own choice of opponent strength and a waiting puzzle belonged to the old rating.
 */
export function setRatings(p: Profile, elo: number, now = Date.now()) {
  const themes = Object.fromEntries(Object.entries(p.themes).map(([name, s]) => [name, { elo: s.elo, n: s.n }]));
  p.resets = [...(p.resets ?? []), { t: now, to: elo, puzzle: p.elo.puzzle, play: p.elo.play, ...(p.tc ? { tc: p.tc } : {}), themes }].slice(-50);
  p.elo = { puzzle: elo, play: elo };
  p.count = { puzzle: 0, play: 0 };
  p.puzzleRd = p.rd = RD_RESET;
  p.puzzleAt = p.ratedAt = now;
  const one = (): Rated => ({ elo, n: 0, rd: RD_RESET, t: now });
  p.tc = { bullet: one(), blitz: one(), rapid: one() };
  for (const s of Object.values(p.themes)) s.elo = elo;
  p.offerReset = false;
  p.pending = null;
  delete p.settings.strength;
}

/** The highest puzzle rating you have held before setting it, so that nothing reached is taken back. */
export const heldPuzzle = (p: Profile) => Math.max(p.elo.puzzle, ...(p.resets ?? []).map((r) => r.puzzle));

export function applyResult(p: Profile, cat: Category, opponent: number, score: number, now = Date.now()) {
  const old = ratingOf(p, cat);
  const next = glicko(old.elo, idleRd(old.rd ?? RD_START, old.t, now), opponent, score);
  if (cat === 'none') {
    p.elo.play = next.rating;
    p.rd = next.rd;
    p.ratedAt = now;
    p.count.play++;
  } else {
    p.tc ??= seedRatings(p);
    p.tc[cat] = { elo: next.rating, rd: next.rd, n: old.n + 1, t: now };
  }
  return { elo: next.rating, delta: next.rating - old.elo };
}

/** Twice the deviation, to the nearest 10: about 95 in 100 such ranges hold the true value. */
export const margin = (rd: number) => Math.round(rd / 5) * 10;

/** The give-or-take to show with a rating: undefined once settled. */
export function uncertainty(r: Rated, now = Date.now(), cap = RD_START): number | undefined {
  const rd = idleRd(r.rd ?? RD_START, r.t, now, cap);
  return rd < RD_SETTLED ? undefined : margin(rd);
}
export const describeRating = (r: Rated, now = Date.now(), cap = RD_START) => {
  const u = uncertainty(r, now, cap);
  return u ? `${r.elo} \u00b1 ${u}` : `${r.elo}`;
};
/** Beside a name during a game, as chess sites write it: "800?" until the rating has settled. */
export const gameRating = (r: Rated, now = Date.now()) => `${r.elo}${uncertainty(r, now) ? '?' : ''}`;
export const puzzleMargin = (p: Profile, now = Date.now()) => uncertainty(puzzleRated(p), now, RD_NEW);
export const puzzleText = (p: Profile, now = Date.now()) => describeRating(puzzleRated(p), now, RD_NEW);
