/** "Use your clock": quiet positions deserve a quick move, critical ones deserve real thought. */

/** [position, 1 when only one move is good, the good moves, where it came from] */
export type ClockRow = [string, 0 | 1, string, string];

export const POSITIONS = 6;
/** Seconds for the whole set, by level. Six positions deserve about three and a half minutes. */
export const BUDGET = [300, 240, 210, 180, 150];
/** What each kind deserves, in seconds. */
export const DESERVES = { quiet: 10, critical: 60 };

export interface Answer { critical: boolean; right: boolean; seconds: number }

/**
 * Time well spent: a quiet move found within 15 seconds; a critical one solved within a minute and a
 * half, or missed only after half a minute of looking.
 */
export const wellSpent = ({ critical, right, seconds }: Answer) =>
  critical ? (right ? seconds <= 90 : seconds >= 30) : right && seconds <= 15;

export type Verdict = 'more' | 'less' | 'right';
/** Whether the position got the time it deserved. */
export function timeVerdict({ critical, right, seconds }: Answer): Verdict {
  if (critical) return !right && seconds < 30 ? 'more' : seconds > 90 ? 'less' : 'right';
  return seconds > 15 ? 'less' : 'right';
}

/** One point for the move and one for the time, out of two a position. */
export const clockScore = (answers: Answer[]) => answers.reduce((n, a) => n + Number(a.right) + Number(wellSpent(a)), 0);

/** Six positions, two to four of them critical, in random order. */
export function clockRound(rows: ClockRow[], rng: () => number = Math.random): ClockRow[] {
  const shuffled = <T>(list: T[]) => {
    const a = [...list];
    for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rng() * (i + 1)); [a[i], a[j]] = [a[j]!, a[i]!]; }
    return a;
  };
  const critical = 2 + Math.floor(rng() * 3);
  return shuffled([
    ...shuffled(rows.filter((r) => r[1])).slice(0, critical),
    ...shuffled(rows.filter((r) => !r[1])).slice(0, POSITIONS - critical),
  ]);
}

let rows: Promise<ClockRow[]> | null = null;
export function loadClock(): Promise<ClockRow[]> {
  rows ??= fetch(`${import.meta.env.BASE_URL}data/clock.json`).then((r) => {
    if (!r.ok) throw new Error('The position file is missing. Reconnect once and reload.');
    return r.json() as Promise<ClockRow[]>;
  }).catch((e) => { rows = null; throw e; });
  return rows;
}
