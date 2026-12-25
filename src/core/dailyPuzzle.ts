import { dayFraction } from './practice';
import { dayKey } from './stats';
import type { DailyRecord, LogEntry, Profile } from './types';

/** The first day in the daily puzzle calendar: the app's first day. */
export const DAILY_START = '2026-12-24';

/** Monday is the easiest (800) and Sunday the hardest (1400). The same for everyone, always. */
export const dailyBand = (date: string) => 800 + 100 * ((new Date(`${date}T12:00:00`).getDay() + 6) % 7);
export const dailyFraction = (date: string) => dayFraction(date);

export const validDate = (date: string, today: string) =>
  /^\d{4}-\d\d-\d\d$/.test(date) && date >= DAILY_START && date <= today;

/** Records for the daily puzzles in the history, from before they were kept by date. */
export function seedDailies(log: LogEntry[], daily: Profile['daily']): Record<string, DailyRecord> | null {
  const out: Record<string, DailyRecord> = {};
  for (const e of log) {
    if (e.k !== 'puzzle' || e.mode !== 'daily') continue;
    const date = daily?.puzzle.id === e.pid ? daily.date : dayKey(e.t);
    const old = out[date];
    if (!old) out[date] = { id: e.pid, rating: e.rating, solved: e.ok };
    else if (e.ok && old.id === e.pid) old.solved = true;
  }
  return Object.keys(out).length ? out : null;
}

export interface MonthDay { date: string; day: number; open: boolean; record?: DailyRecord }

/** One month as calendar cells, Monday first; null pads the first week. `month` is "2026-12". */
export function monthCells(month: string, today: string, records: Record<string, DailyRecord> = {}): (MonthDay | null)[] {
  const [y, m] = month.split('-').map(Number) as [number, number];
  const lead = (new Date(y, m - 1, 1, 12).getDay() + 6) % 7;
  const length = new Date(y, m, 0, 12).getDate();
  return [
    ...Array<null>(lead).fill(null),
    ...Array.from({ length }, (_, i) => {
      const date = `${month}-${String(i + 1).padStart(2, '0')}`;
      const record = records[date];
      return { date, day: i + 1, open: validDate(date, today) || !!record, record };
    }),
  ];
}

export function addMonths(month: string, n: number): string {
  const [y, m] = month.split('-').map(Number) as [number, number];
  return dayKey(new Date(y, m - 1 + n, 1, 12).getTime()).slice(0, 7);
}
