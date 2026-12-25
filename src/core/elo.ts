import type { Profile } from './types';

export const MIN_ELO = 100;
export const MAX_ELO = 3200;
export const THEME_K = 32;
export const PLACEMENT_K = [120, 120, 90, 90, 60, 60, 45, 45, 40, 40];

/** Content and roadmap level 1-5 for a rating. */
export const levelFor = (elo: number) => (elo < 900 ? 1 : elo < 1200 ? 2 : elo < 1500 ? 3 : elo < 1800 ? 4 : 5);

export const clampElo = (r: number) => Math.min(MAX_ELO, Math.max(MIN_ELO, Math.round(r)));
export const expected = (me: number, opp: number) => 1 / (1 + 10 ** ((opp - me) / 400));
/** n = number of rated results already played. */
export const kFor = (n: number) => (n < 30 ? 40 : n < 150 ? 24 : 16);
export const updateElo = (me: number, opp: number, score: number, k: number) =>
  clampElo(me + k * (score - expected(me, opp)));

export function applyThemes(p: Profile, themes: string[], rating: number, score: number) {
  for (const name of themes) {
    const s = p.themes[name] ?? { elo: p.elo.puzzle, n: 0, ok: 0 };
    p.themes[name] = { elo: updateElo(s.elo, rating, score, THEME_K), n: s.n + 1, ok: s.ok + score };
  }
}

/** First attempt on a new puzzle: overall and theme ratings. */
export function applyPuzzle(p: Profile, themes: string[], rating: number, score: number) {
  applyThemes(p, themes, rating, score);
  p.elo.puzzle = updateElo(p.elo.puzzle, rating, score, kFor(p.count.puzzle));
  p.count.puzzle++;
}

export function applyGame(p: Profile, opponent: number, score: number) {
  p.elo.play = updateElo(p.elo.play, opponent, score, kFor(p.count.play));
  p.count.play++;
}
