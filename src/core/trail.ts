// Where the arrow of a lesson goes: the nearest page behind that lists lessons, never another lesson.

/** The screens visited, by their number in the browser's history. `at` is the one on show. */
export interface Trail { at: number; routes: (string | null)[] }

/**
 * A screen is on show. `known` is the number its history entry already has: going back or forward, or a reload.
 * A new entry comes after the one on show, and loses what was ahead, or takes its place where it `replaced` it.
 */
export function arrive(t: Trail, route: string, known: number | undefined, replaced: boolean): Trail {
  const at = known ?? Math.max(0, replaced ? t.at : t.at + 1);
  const routes = known === undefined && !replaced ? t.routes.slice(0, at) : [...t.routes];
  while (routes.length < at) routes.push(null);
  routes[at] = route;
  return { at, routes };
}

/** Which side the screen now on show comes in from. The first one, and one tab after another, only fade. */
export function way(before: Trail, after: Trail): 'forward' | 'back' | 'fade' {
  const tab = (r: string) => /^\/(home|puzzles|learn|play|more)?$/.test(r);
  const from = before.routes[before.at], to = after.routes[after.at];
  if (typeof from !== 'string' || typeof to !== 'string' || (tab(from) && tab(to))) return 'fade';
  return after.at > before.at ? 'forward' : after.at < before.at ? 'back' : 'fade';
}

export type Lists = (route: string) => boolean;
export const listsLessons: Lists = (r) => /^\/(learn(\/|$)|track\/|path\/|roadmap$|search$)/.test(r);
export const listsPuzzles: Lists = (r) => r === '/puzzles';
/** A puzzle on the board, which a pattern lesson it sent you to hands you back to. */
export const isPuzzle: Lists = (r) => /^\/(puzzles\/(train|daily(?!\/calendar)|rush|streak|history|sets)|review$|lesson\/)/.test(r);

/** How many entries back the nearest such page is. Null where there is none, or the trail does not fit the screen. */
export function stepsBack(t: Trail, here: string, lists: Lists): number | null {
  if (t.routes[t.at] !== here) return null;
  for (let i = t.at - 1; i >= 0; i--) {
    const r = t.routes[i];
    if (typeof r !== 'string') return null;
    if (lists(r)) return t.at - i;
  }
  return null;
}
