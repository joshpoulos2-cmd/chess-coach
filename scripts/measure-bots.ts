// The arithmetic for measure-bots.test.ts.
export interface Side { elo: number; bot?: string }
export interface Job { key: string; a: Side; b: Side; gap?: number; games?: number; within?: number; max?: number }

const eloOf = (p: number) => -400 * Math.log10(1 / Math.min(0.995, Math.max(0.005, p)) - 1);

/** a's lead in Elo with a range of z standard errors (Wilson's, so a one-sided score keeps a real range). */
export function estimate(scores: number[], z = 1.96) {
  const n = scores.length;
  const p = scores.reduce((s, x) => s + x, 0) / n;
  // Draws narrow the spread; the two imagined half points keep it from vanishing.
  const variance = (scores.reduce((s, x) => s + (x - p) ** 2, 0) + 0.5) / (n + 2);
  const k = (z * z) / n;
  const mid = (p + k / 2) / (1 + k);
  const half = (z / (1 + k)) * Math.sqrt(variance / n + (k / (4 * n)));
  return { elo: eloOf(p), lo: eloOf(mid - half), hi: eloOf(mid + half) };
}

/** Looking after every game calls for a wider range than a single look would. */
export function finished(job: Job, scores: number[]): boolean {
  const n = scores.length;
  if (job.games) return n >= job.games;
  if (n >= (job.max ?? 400)) return true;
  if (n < 40) return false;
  const { lo, hi } = estimate(scores, 2.4);
  const gap = job.gap ?? 0;
  const within = job.within ?? 100;
  return (lo - gap > -within && hi - gap < within) || lo - gap > within || hi - gap < -within;
}
