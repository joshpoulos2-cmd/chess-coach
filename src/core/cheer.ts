// The rules for celebrations: what earns one, and that each is earned once.
import type { Store } from './store';
import type { Plan, Settings } from './types';

export type Burst = 'big' | 'small';

/** On unless turned off. */
export const cheering = (s: Settings) => s.celebrate !== false;

export const thirdCrown = (had: number, now: number) => had < 3 && now === 3;

/** A step game that counts is the bigger news; any other rated win is a small one. */
export const gameBurst = (stepsCounted: number, rated: boolean, score: number): Burst | null =>
  stepsCounted > 0 ? 'big' : rated && score === 1 ? 'small' : null;

/** 3, then 5 and every fifth after it. */
export const runMilestone = (n: number) => n === 3 || (n >= 5 && n % 5 === 0);

const planDone = (p: Plan) => p.steps.length > 0 && p.steps.every((s) => s.done >= s.target);

/**
 * Calls `fire` when the plan in hand goes from unfinished to finished. A plan that is already finished when
 * first seen (the app opened again, a backup restored) is a different object, and says nothing.
 */
export function watchPlan(store: Pick<Store, 'data' | 'subscribe'>, fire: () => void) {
  let plan = store.data.profile.plan;
  let done = !!plan && planDone(plan);
  /** The day already cheered: a plan remade for other minutes is not a second day. */
  let cheered = '';
  return store.subscribe(() => {
    const now = store.data.profile.plan;
    const is = !!now && planDone(now);
    const finished = !!now && now === plan && !done && is && cheered !== now.date;
    plan = now;
    done = is;
    if (finished) { cheered = now.date; fire(); }
  });
}
