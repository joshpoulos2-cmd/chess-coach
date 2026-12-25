import type { LogEntry, Profile } from './types';

export type Progress = 'New' | 'Learning' | 'Solid' | 'Strong';
type PuzzleEntry = Extract<LogEntry, { k: 'puzzle' }>;

export const attempts = (log: LogEntry[]) => log.filter((e): e is PuzzleEntry => e.k === 'puzzle');

/** Where you are with a theme, from your last ten first tries and your rating there. */
export function themeProgress(p: Profile, log: LogEntry[], theme: string): Progress {
  const recent = attempts(log).filter((e) => e.mode !== 'review' && e.themes.includes(theme)).slice(-10);
  if (!recent.length && !p.themes[theme]?.n) return 'New';
  if (recent.length < 5) return 'Learning';
  const right = recent.filter((e) => e.ok).length / recent.length;
  if (right >= 0.8 && (p.themes[theme]?.elo ?? 0) >= p.elo.puzzle) return 'Strong';
  return right >= 0.6 ? 'Solid' : 'Learning';
}

/** Every puzzle you have tried, newest first, each with how your latest go went. */
export function history(log: LogEntry[]): PuzzleEntry[] {
  const latest = new Map<string, PuzzleEntry>();
  for (const e of attempts(log)) latest.set(e.pid, e);
  return [...latest.values()].sort((a, b) => b.t - a.t);
}

export interface Tally { n: number; ok: number }
export const share = (t: Tally) => (t.n ? Math.round((100 * t.ok) / t.n) : 0);

/** Themes with enough tries to say something, best first. Broad labels say nothing, so they are left out. */
export function ranked(rates: Record<string, Tally>, least = 4): [string, Tally][] {
  return Object.entries(rates)
    .filter(([t, s]) => s.n >= least && !['middlegame', 'endgame', 'opening'].includes(t))
    .sort((a, b) => share(b[1]) - share(a[1]) || b[1].n - a[1].n);
}

/** The most clean first tries in a row, ever. */
export function bestRun(log: LogEntry[]): number {
  let best = 0;
  let run = 0;
  for (const e of attempts(log)) {
    if (e.mode === 'review') continue;
    run = e.ok ? run + 1 : 0;
    best = Math.max(best, run);
  }
  return best;
}
