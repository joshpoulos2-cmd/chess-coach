import { puzzleMargin } from '../core/rating';
import type { Profile } from '../core/types';

/** The give-or-take beside a puzzle rating, gone once it is settled. */
export function Sure({ p }: { p: Profile }) {
  const u = puzzleMargin(p);
  return u ? <small class="sure"> ± {u}</small> : null;
}
