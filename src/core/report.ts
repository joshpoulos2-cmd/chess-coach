import { yours } from './yours';
import { dayKey, themeLabel, themeRates } from './stats';
import type { AppData, Game, LogEntry } from './types';

/** Last week in figures, shown from Monday until it is read. */

/** Local midnight on the Monday of this week. */
export function monday(now = Date.now()): number {
  const d = new Date(now);
  d.setHours(0, 0, 0, 0);
  d.setDate(d.getDate() - ((d.getDay() + 6) % 7));
  return d.getTime();
}

export interface Change { label: string; from: number; to: number }
export interface Report {
  /** The day key of this week's Monday. */
  week: string;
  sec: number;
  solved: number;
  games: number;
  changes: Change[];
  bestWin: { game: Game; elo: number } | null;
  /** Lowest solve rate of the week, when there were enough tries to say. */
  weak: string | null;
}

const RATING_NAME = { puzzle: 'Puzzle', none: 'Untimed', bullet: 'Bullet', blitz: 'Blitz', rapid: 'Rapid' } as const;

export function weeklyReport(data: AppData, now = Date.now()): Report | null {
  const end = monday(now);
  const start = monday(end - 86_400_000);
  const within = (t: number) => t >= start && t < end;

  let sec = 0;
  const day = new Date(start);
  for (let i = 0; i < 7; i++, day.setDate(day.getDate() + 1)) sec += data.profile.days[dayKey(day.getTime())]?.sec ?? 0;

  const solved = data.log.filter((e) => e.k === 'puzzle' && e.ok && within(e.t)).length;
  const played = Object.values(data.games).filter((g) => g.source !== 'pgn' && yours(g) && within(g.t));
  const series = (e: LogEntry) => (e.k === 'puzzle' ? 'puzzle' : (e.tc ?? 'none'));
  const changes = (Object.keys(RATING_NAME) as (keyof typeof RATING_NAME)[]).flatMap((key) => {
    // Ratings you set yourself are not a week's gain or loss.
    const since = data.profile.resets?.at(-1)?.t ?? 0;
    const all = data.log.filter((e) => series(e) === key && e.t >= since && e.t < end);
    const during = all.filter((e) => within(e.t));
    // A change needs a figure from before the week.
    const before = all.filter((e) => e.t < start).at(-1);
    return during.length && before && during.at(-1)!.elo !== before.elo
      ? [{ label: RATING_NAME[key], from: before.elo, to: during.at(-1)!.elo }] : [];
  });
  if (!sec && !solved && !played.length) return null;

  const wins = played.flatMap((g) => {
    const elo = g.botElo ?? g.oppElo;
    const won = g.result === (g.userColor === 'white' ? '1-0' : '0-1');
    return won && elo ? [{ game: g, elo }] : [];
  }).sort((a, b) => b.elo - a.elo);
  const weak = Object.entries(themeRates(data.log.filter((e) => e.t < end), start))
    .filter(([t, s]) => s.n >= 10 && s.ok / s.n < 0.6 && t !== 'middlegame' && t !== 'endgame' && t !== 'opening')
    .sort((a, b) => a[1].ok / a[1].n - b[1].ok / b[1].n)[0];

  return {
    week: dayKey(end), sec, solved, games: played.length, changes, bestWin: wins[0] ?? null,
    weak: weak ? `${themeLabel(weak[0])}: ${weak[1].ok} of ${weak[1].n} solved.` : null,
  };
}
