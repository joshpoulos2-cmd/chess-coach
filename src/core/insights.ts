import { CONTENT, type Content } from './roadmap';
import { findingsFor } from './findings';
import { yours } from './yours';
import { counts, factsOf, type Facts } from './facts';
import type { AppData, Game } from './types';

/** Old games say little about you now. */
export const WINDOW = 300;
/** Reviewed games needed before anything is claimed. */
export const MIN_GAMES = 8;

export interface Bar { label: string; games: number; value: number | null; text: string }
export interface Chart { title: string; note: string; bars: Bar[] }

/** The latest reviewed games, newest first. */
export function reviewed(games: Record<string, Game>): Facts[] {
  return Object.values(games).filter(counts).sort((a, b) => b.t - a.t)
    .flatMap((g) => factsOf(g) ?? []).slice(0, WINDOW);
}

/** Reviews still to do, newest first. */
export const unreviewed = (games: Record<string, Game>) =>
  Object.values(games).filter((g) => !g.review && g.source !== 'pgn' && yours(g) && g.moves.length >= 20).sort((a, b) => b.t - a.t);

/** Rows with fewer games than this show a count, not a figure. */
export const MIN_ROW = 5;

function bars(facts: Facts[], rows: [string, (f: Facts) => boolean][], value: (f: Facts) => number | null): Bar[] {
  return rows.flatMap(([label, test]) => {
    const values = facts.filter(test).flatMap((f) => value(f) ?? []);
    if (!values.length) return [];
    const v = values.length >= MIN_ROW ? Math.round(values.reduce((s, x) => s + x, 0) / values.length) : null;
    return [{ label, games: values.length, value: v, text: v === null ? 'Too few games' : `${v}%` }];
  });
}

export function charts(facts: Facts[]): Chart[] {
  const accuracy = (f: Facts) => f.accuracy;
  const phase = (p: 'opening' | 'middlegame' | 'endgame'): Bar[] =>
    bars(facts, [[p[0]!.toUpperCase() + p.slice(1), (f) => f.phase[p].n >= 5]], (f) => (f.phase[p].n >= 5 ? f.phase[p].sum / f.phase[p].n : null));
  const share = (title: string, test: (f: Facts) => boolean, good: (f: Facts) => boolean): Bar => {
    const all = facts.filter((f) => f.score !== null && test(f));
    const hits = all.filter(good).length;
    const v = all.length >= MIN_ROW ? Math.round((100 * hits) / all.length) : null;
    return { label: title, games: all.length, value: v, text: all.length ? `${hits} of ${all.length}` : 'None yet' };
  };
  const names = [...new Set(facts.flatMap((f) => (f.opening ? [f.opening] : [])))]
    .map((o) => ({ o, n: facts.filter((f) => f.opening === o).length }))
    .sort((a, b) => b.n - a.n).slice(0, 6);
  return [
    { title: 'Accuracy by phase', note: 'Book moves are left out.', bars: [...phase('opening'), ...phase('middlegame'), ...phase('endgame')] },
    { title: 'Accuracy by colour', note: '', bars: bars(facts, [['White', (f) => f.color === 'white'], ['Black', (f) => f.color === 'black']], accuracy) },
    { title: 'Accuracy by clock', note: '', bars: bars(facts,
      [['Bullet', (f) => f.speed === 'bullet'], ['Blitz', (f) => f.speed === 'blitz'], ['Rapid', (f) => f.speed === 'rapid'], ['No clock', (f) => f.speed === 'none']], accuracy) },
    { title: 'Accuracy by opponent', note: 'Imported games only. Stronger means rated more than 75 above you.', bars: bars(facts,
      [['Stronger', (f) => f.opponent === 'stronger'], ['About level', (f) => f.opponent === 'level'], ['Weaker', (f) => f.opponent === 'weaker']], accuracy) },
    { title: 'Accuracy by game length', note: '', bars: bars(facts,
      [['Up to 25 moves', (f) => f.length <= 25], ['26 to 40 moves', (f) => f.length > 25 && f.length <= 40], ['Over 40 moves', (f) => f.length > 40]], accuracy) },
    { title: 'Turning positions into results', note: 'Clearly means the engine had one side far ahead.', bars: [
      share('Won from clearly winning', (f) => f.hadWin, (f) => f.score === 1),
      share('Saved from clearly losing', (f) => f.hadLoss, (f) => (f.score ?? 0) > 0),
    ] },
    { title: 'Score by opening', note: 'A win counts 1 and a draw a half.', bars:
      bars(facts, names.map(({ o }) => [o, (f: Facts) => f.opening === o]), (f) => (f.score === null ? null : f.score * 100)) },
  ].filter((c) => c.bars.length);
}

export function insights(data: AppData, content: Content = CONTENT) {
  const facts = reviewed(data.games);
  return { facts, enough: facts.length >= MIN_GAMES, findings: findingsFor(data, facts, content) };
}
