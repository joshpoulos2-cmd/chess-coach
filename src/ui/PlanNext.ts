import { useState } from 'preact/hooks';
import { go, store } from '../app';
import { nextStep, sameSlot, stepRoute } from '../core/daily';
import type { StepKind } from '../core/types';

/** True once the daily step this screen was opened for has just been completed. */
export function usePlanStep(kind: StepKind) {
  const [active] = useState(() => {
    const s = nextStep(store.data.profile);
    return !!s && sameSlot(s.kind, kind);
  });
  const plan = store.data.profile.plan;
  const complete = active && !!plan && plan.steps.every((s) => !sameSlot(s.kind, kind) || s.done >= s.target);
  const next = () => {
    const s = nextStep(store.data.profile);
    go(s ? stepRoute(s) : '/home', true);
  };
  return { complete, next };
}
