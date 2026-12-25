import { puzzleMargin } from '../core/rating';
import type { Profile } from '../core/types';

/** The question mark after a puzzle rating, as in games, gone once it is settled. Your ratings says how unsure. */
export function Sure({ p }: { p: Profile }) {
  return puzzleMargin(p) ? <>?</> : null;
}
