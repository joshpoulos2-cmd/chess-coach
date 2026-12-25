/** The screens where nothing is under way, so the page may load again. */
const CALM = /^(#\/?(home|today|puzzles|learn|play|more|you)?)?$/;

/** Whether a new version may go in without asking. Once in ten minutes at most, so that it can never loop. */
export function mayUpdate(hash: string, last: string | null, now: number): boolean {
  return CALM.test(hash) && !(now - Number(last ?? 0) < 10 * 60_000);
}
