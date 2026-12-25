import { insights } from './insights';
import { CONTENT, type Content } from './roadmap';
import type { Finding } from './findings';
import type { AppData, PlanStep } from './types';

/** The one thing your games say to work on, for the daily plan, the roadmap and the weekly report. */
export const focus = (data: AppData, content: Content = CONTENT): Finding | null => insights(data, content).findings[0] ?? null;

/** Points today's matching plan step at it. A plan without that kind of step is left alone. */
export function applyFocus(steps: PlanStep[], found: Finding | null): PlanStep[] {
  const want = found?.step;
  if (!want) return steps;
  const learn = ['lesson', 'endgame', 'model', 'unit'];
  const at = steps.findIndex((s) => (learn.includes(want.kind) ? learn.includes(s.kind) : s.kind === want.kind));
  if (at < 0) return steps;
  const old = steps[at]!;
  const title = want.kind === 'puzzles' ? `Solve ${old.target} puzzles` : want.title;
  return steps.map((s, i) => (i === at ? { ...s, kind: want.kind, ref: want.ref, title, reason: `From your games: ${found.title}` } : s));
}
