// What "Solve puzzles" opens, so that the Puzzles tab can say it before it is pressed.
import { pathLevel } from './puzzlePath';
import { THEMES } from './themes';
import type { Profile } from './types';

let taught = false;
/** The lesson offered unasked is offered once while the app is open. */
export const noteTaught = () => { taught = true; };

/** The pattern whose short lesson comes before the puzzles: the trail's next one, if it is new to you. */
export function lessonFirst(p: Profile, done = taught): string | undefined {
  const { theme } = pathLevel(p);
  // A puzzle left half done is finished first.
  const unseen = !p.seenThemes?.includes(theme) && !p.themes[theme]?.n;
  return !done && !p.pending && unseen && THEMES[theme] && THEMES[theme].group !== 'Phases' ? theme : undefined;
}
