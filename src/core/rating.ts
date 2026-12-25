import type { Category } from './clock';
import { clampElo } from './elo';
import type { Profile, Rated } from './types';

export const RD_START = 200;
export const RD_FLOOR = 45;
/** Below this the rating is no longer shown as provisional. */
export const RD_SETTLED = 80;
/** Uncertainty regrown per day idle: from the floor to about 100 in two months. */
const C2 = (100 ** 2 - RD_FLOOR ** 2) / 60;
/** The bots are calibrated, so their own uncertainty is small. */
const OPPONENT_RD = 30;
const Q = Math.LN10 / 400;

export const idleRd = (rd: number, last: number | undefined, now: number) =>
  Math.min(RD_START, Math.sqrt(rd * rd + C2 * Math.max(0, last === undefined ? 0 : (now - last) / 86_400_000)));

/** One game of Glicko: rating plus deviation, no volatility. */
export function glicko(rating: number, rd: number, opponent: number, score: number) {
  const g = 1 / Math.sqrt(1 + (3 * Q * Q * OPPONENT_RD ** 2) / Math.PI ** 2);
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

/** Each clock category starts from the untimed play rating. */
export const seedRatings = (p: Profile): NonNullable<Profile['tc']> => ({
  bullet: { elo: p.elo.play, n: 0 }, blitz: { elo: p.elo.play, n: 0 }, rapid: { elo: p.elo.play, n: 0 },
});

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

/** How sure we are: undefined once settled, else the give-or-take, rounded. */
export function uncertainty(r: Rated, now = Date.now()): number | undefined {
  const rd = idleRd(r.rd ?? RD_START, r.t, now);
  return rd < RD_SETTLED ? undefined : Math.round(rd / 5) * 5;
}
export const describeRating = (r: Rated, now = Date.now()) => {
  const u = uncertainty(r, now);
  return u ? `${r.elo}, give or take ${u}` : `${r.elo}`;
};
