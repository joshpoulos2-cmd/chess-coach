// Looking back in a lesson: which screen is on. The live place never moves while an earlier one is looked at.

/** The screen before the one on show. */
export const stepBack = (at: number) => Math.max(0, at - 1);

/** The screen after `back`, or null where that is the live place again. */
export const stepForward = (back: number, live: number): number | null => (back + 1 < live ? back + 1 : null);
