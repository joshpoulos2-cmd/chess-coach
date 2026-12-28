import { useEffect, useState } from 'preact/hooks';
import { loseOwnership } from './core/owner';
import { arrive, listsLessons, stepsBack, way, type Lists, type Trail } from './core/trail';
import { idbBackend, Store } from './core/store';

export const store = new Store(idbBackend());
// The first listener, so localStorage is shut before any screen is taken down and saves on its way out.
store.subscribe(() => { if (store.elsewhere) loseOwnership(); });

/** Re-renders the caller after every write. */
export function useStore(): Store {
  const [, set] = useState(store.version);
  useEffect(() => {
    set(store.version);
    return store.subscribe(() => set(store.version));
  }, []);
  return store;
}

export const go = (path: string, replace = false) => {
  if (!replace) location.hash = path;
  // Where it is there already, replacing would only lose the entry's number.
  else if (location.hash !== `#${path}`) {
    replacing = true;
    location.replace(`#${path}`);
  }
};

// Each entry of the history is given a number, and the screens are listed by it, so that the arrow of a lesson can
// find the page it came from however many lessons have gone by. The list is lost when the app is closed, and then
// the arrow goes to the list of lessons.
let trail: Trail = { at: -1, routes: [] };
let replacing = false;
let settled = 0;
const here = () => location.hash.slice(1) || '/';
function note() {
  const known = (history.state as { n?: number } | null)?.n;
  const before = trail;
  trail = arrive(trail, here(), known, replacing);
  replacing = false;
  // Only for the screen about to open: one that changes inside itself afterwards does not slide in again.
  document.documentElement.dataset.way = way(before, trail);
  clearTimeout(settled);
  settled = window.setTimeout(() => { delete document.documentElement.dataset.way; }, 300);
  if (known === undefined) history.replaceState({ ...history.state, n: trail.at }, '');
  try { sessionStorage.setItem('trail', JSON.stringify(trail.routes)); } catch { /* Shut: the list lasts as long as the page. */ }
}
if (typeof window !== 'undefined' && typeof history !== 'undefined') {
  try {
    const kept: unknown = JSON.parse(sessionStorage.getItem('trail') ?? '[]');
    if (Array.isArray(kept)) trail.routes = kept as Trail['routes'];
  } catch { /* Nothing kept. */ }
  // Before any screen listens, so that the number is there when it draws.
  note();
  addEventListener('hashchange', note);
}

/** The page `leave` would go to. */
export function leaveTarget(lists: Lists = listsLessons, fallback = '/learn'): string {
  const k = stepsBack(trail, here(), lists);
  return k ? trail.routes[trail.at - k]! : fallback;
}

/** To the nearest page behind that `lists` what is on screen, or in its place where there is none. */
export function leave(lists: Lists = listsLessons, fallback = '/learn') {
  const k = stepsBack(trail, here(), lists);
  if (k) history.go(-k);
  else go(fallback, true);
}

/** The screen the arrow of the browser would go to. */
export const cameFrom = () => trail.routes[trail.at - 1] ?? '';

export const back = (fallback: string) => {
  if (history.length > 1) history.back();
  else go(fallback, true);
};
