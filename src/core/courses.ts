import type { Lesson } from '#lessons';
import type { Profile } from './types';

export const doneCount = (p: Profile, list: Lesson[]) => list.filter((l) => p.lessons[l.id]?.done).length;

/** Lessons begun and not finished. */
export const inProgress = (p: Profile, list: Lesson[]) =>
  list.filter((l) => (p.lessons[l.id]?.done ? p.lessons[l.id]!.again ?? 0 : p.lessons[l.id]?.step ?? 0) > 0);

/** Where "Continue" leads in a course: one under way, else the first open one at your level or above, else any open. */
export function nextInCourse(p: Profile, list: Lesson[], level: number): Lesson | null {
  const open = list.filter((l) => !p.lessons[l.id]?.done);
  return inProgress(p, open)[0] ?? open.find((l) => l.level >= level) ?? open[0] ?? null;
}
