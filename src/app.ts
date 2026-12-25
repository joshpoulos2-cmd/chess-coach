import { useEffect, useState } from 'preact/hooks';
import { loseOwnership } from './core/owner';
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
  if (replace) location.replace(`#${path}`);
  else location.hash = path;
};

export const back = (fallback: string) => {
  if (history.length > 1) history.back();
  else go(fallback, true);
};
