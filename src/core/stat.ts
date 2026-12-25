/** Small sample statistics. Everything Insights claims has to get past these. */

/** How sure a claim must be. Stricter than usual, because many things are compared at once. */
export const Z = 2.8;

export const mean = (a: number[]) => a.reduce((s, x) => s + x, 0) / a.length;

function variance(a: number[], floor: number) {
  const m = mean(a);
  return Math.max(floor * floor, a.reduce((s, x) => s + (x - m) ** 2, 0) / Math.max(1, a.length - 1));
}

/** Student's t for the same confidence as `z`, which matters below about 30 samples. */
export const tValue = (df: number, z = Z) => z + (z ** 3 + z) / (4 * df) + (5 * z ** 5 + 16 * z ** 3 + 3 * z) / (96 * df * df);

export interface Gap { diff: number; /** Even the near end of the interval is below zero. */ below: boolean }

/** Mean of `a` minus mean of `b` (Welch). `floor` is the least spread we will believe. */
export function compare(a: number[], b: number[], floor: number): Gap {
  const va = variance(a, floor) / a.length;
  const vb = variance(b, floor) / b.length;
  const se = Math.sqrt(va + vb);
  const df = (va + vb) ** 2 / (va ** 2 / Math.max(1, a.length - 1) + vb ** 2 / Math.max(1, b.length - 1));
  const diff = mean(a) - mean(b);
  return { diff, below: diff + tValue(df) * se < 0 };
}

/** Whether paired differences sit clearly below zero. */
export function paired(d: number[], floor: number): Gap {
  const se = Math.sqrt(variance(d, floor) / d.length);
  const diff = mean(d);
  return { diff, below: diff + tValue(d.length - 1) * se < 0 };
}

/** Wilson score interval for a share. */
export function wilson(hits: number, n: number, z = 1.64): [number, number] {
  if (!n) return [0, 1];
  const p = hits / n;
  const d = 1 + (z * z) / n;
  const mid = p + (z * z) / (2 * n);
  const half = z * Math.sqrt((p * (1 - p)) / n + (z * z) / (4 * n * n));
  return [(mid - half) / d, (mid + half) / d];
}
