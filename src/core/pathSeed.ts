import { needFor, pointsFor } from './puzzlePath';
import type { LogEntry } from './types';

/** The furthest up the trail that earlier solves can place you. */
const TOP_LEVEL = 10;
const CAP = Array.from({ length: TOP_LEVEL - 1 }, (_, i) => needFor(i + 1)).reduce((a, b) => a + b, 0);

/** Path points earned by the solves already in the log. Placement is a test, so it does not count. */
export function seedPathPoints(log: LogEntry[]): number {
  let points = 0;
  let run = 0;
  for (const e of [...log].sort((a, b) => a.t - b.t)) {
    if (e.k !== 'puzzle' || e.mode === 'placement') continue;
    run = e.ok ? run + 1 : 0;
    points += pointsFor({ clean: e.ok, solved: e.ok, run });
  }
  return Math.min(CAP, points);
}
