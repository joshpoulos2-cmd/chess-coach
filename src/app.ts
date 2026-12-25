import { useEffect, useState } from 'preact/hooks';
import { idbBackend, Store } from './core/store';

export const store = new Store(idbBackend());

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
