// The lesson before the one being taken, from the same course as the trail and the end page.
import type { Opening } from '#openings';
import { useMemo } from 'preact/hooks';
import { store } from '../app';
import { placeOf } from '../core/begun';
import { buildCourse, prevLesson, redo } from '../core/course';
import { crownOf, unitsOf } from '../core/path';
import { useTracks } from './useTracks';

export interface Previous { title: string; to: string }

/** `opening`: where the lesson is in its opening, for one the course does not hold. */
export function usePrevious(key: string, opening?: { o: Opening; n: number }): Previous | null {
  const tracks = useTracks();
  return useMemo(() => {
    if (!tracks) return null;
    const p = store.data.profile;
    const { stops } = buildCourse(p, tracks);
    const found = prevLesson(stops, key);
    if (!stops.some((s) => s.key === key) && opening && opening.n > 0) {
      const u = unitsOf(opening.o)[opening.n - 1]!;
      const to = `/unit/${opening.o.id}/${u.n}`;
      return { title: u.title, to: redo({ to, crowns: crownOf(p, u), begun: placeOf(p, u.key) ?? undefined }) };
    }
    return found && { title: found.title, to: redo(found) };
  }, [tracks, key]);
}
