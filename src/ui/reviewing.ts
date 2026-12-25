import { useEffect, useState } from 'preact/hooks';
import { store } from '../app';
import { getEngine } from '../core/engine';
import { playing, reviewQueue } from '../core/reviewQueue';

export const reviewing = reviewQueue(store, getEngine, () => playing(location.hash));

export function useReviewing() {
  const [state, set] = useState(reviewing.state);
  useEffect(() => {
    set(reviewing.state());
    return reviewing.subscribe(() => set(reviewing.state()));
  }, []);
  return state;
}
