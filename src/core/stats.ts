import type { DayStat, LogEntry } from './types';

export const THEME_LABEL: Record<string, string> = {
  mateIn1: 'Mate in 1', mateIn2: 'Mate in 2', mateIn3: 'Mate in 3', backRankMate: 'Back-rank mates',
  smotheredMate: 'Smothered mates', fork: 'Forks', pin: 'Pins', skewer: 'Skewers', hangingPiece: 'Loose pieces',
  discoveredAttack: 'Discovered attacks', doubleCheck: 'Double checks', deflection: 'Deflections',
  attraction: 'Attraction', trappedPiece: 'Trapped pieces', capturingDefender: 'Removing the defender', interference: 'Interference', clearance: 'Clearance',
  intermezzo: 'In-between moves', quietMove: 'Quiet moves', defensiveMove: 'Defensive moves',
  sacrifice: 'Sacrifices', promotion: 'Promotions', advancedPawn: 'Advanced pawns', xRayAttack: 'X-ray attacks',
  zugzwang: 'Zugzwang', kingsideAttack: 'Kingside attacks', exposedKing: 'Exposed kings',
  pawnEndgame: 'Pawn endings', rookEndgame: 'Rook endings', queenEndgame: 'Queen endings',
  bishopEndgame: 'Bishop endings', knightEndgame: 'Knight endings', endgame: 'Endgames',
  middlegame: 'Middlegames', opening: 'Opening tactics',
};
export const themeLabel = (t: string) => THEME_LABEL[t] ?? t;

export function dayKey(t = Date.now()): string {
  const d = new Date(t);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

const daysAgo = (now: number, n: number) => {
  const d = new Date(now);
  d.setHours(12, 0, 0, 0);
  d.setDate(d.getDate() - n);
  return d.getTime();
};

export const activeDay = (d?: DayStat) => !!d && d.puzzles + d.reviews + d.lessons + d.lines + d.games > 0;

/** Consecutive active days. Today not yet done does not break it. */
export function streak(days: Record<string, DayStat>, now = Date.now()): number {
  let n = 0;
  for (let i = activeDay(days[dayKey(now)]) ? 0 : 1; activeDay(days[dayKey(daysAgo(now, i))]); i++) n++;
  return n;
}

export function lastDays(n: number, now = Date.now()): string[] {
  return Array.from({ length: n }, (_, i) => dayKey(daysAgo(now, n - 1 - i)));
}

export function themeRates(log: LogEntry[], since: number): Record<string, { n: number; ok: number }> {
  const out: Record<string, { n: number; ok: number }> = {};
  for (const e of log) {
    if (e.k !== 'puzzle' || e.t < since || e.mode === 'review') continue;
    for (const t of e.themes) {
      const s = (out[t] ??= { n: 0, ok: 0 });
      s.n++;
      if (e.ok) s.ok++;
    }
  }
  return out;
}

export function weakestThisWeek(log: LogEntry[], now = Date.now()): { theme: string; pct: number } | null {
  const rates = Object.entries(themeRates(log, now - 7 * 86_400_000))
    .filter(([t, s]) => s.n >= 5 && s.ok / s.n < 0.7 && t !== 'middlegame' && t !== 'endgame')
    .map(([theme, s]) => ({ theme, pct: Math.round((100 * s.ok) / s.n) }))
    .sort((a, b) => a.pct - b.pct);
  return rates[0] ?? null;
}

export function formatTime(sec: number): string {
  const m = Math.round(sec / 60);
  return m < 60 ? `${m} min` : `${Math.floor(m / 60)} h ${m % 60} min`;
}
