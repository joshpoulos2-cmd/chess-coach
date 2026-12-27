/**
 * Something left part way: an opening line in the trainer, a position being played out, a model game, or a run of
 * steps. Kept in the profile, so it is in backups. Forgotten when it ends or is restarted. Lesson units are in
 * core/begun.
 */
import type { Store } from './store';
import { START_FEN } from './chess';
import type { Paused, Profile } from './types';

export const KEEP_PAUSED = 40;

export const pausedAt = (p: Profile, key: string): Paused | undefined => p.paused?.[key];

export function pause(store: Store, key: string, at: Omit<Paused, 't'>, now = Date.now()) {
  return store.commit((tx) => {
    const all = { ...tx.profile.paused, [key]: { ...structuredClone(at), t: now } };
    tx.profile.paused = Object.fromEntries(Object.entries(all).sort((a, b) => b[1].t - a[1].t).slice(0, KEEP_PAUSED));
  });
}

export function unpause(store: Store, key: string) {
  if (!store.data.profile.paused?.[key]) return Promise.resolve();
  return store.commit((tx) => {
    tx.profile.paused = Object.fromEntries(Object.entries(tx.profile.paused ?? {}).filter(([k]) => k !== key));
  });
}

/** How many steps were done, or 0 if nothing usable is kept: there are only `max` of them. */
export function stepsDone(p: Profile, key: string, max: number): number {
  const n = pausedAt(p, key)?.n ?? 0;
  return Number.isInteger(n) && n > 0 && n <= max ? n : 0;
}

/**
 * A place in a list that may have changed since. `moves` names what was done, in order, and the place is only
 * used if that is still how the list begins.
 */
export function listPlace(at: Paused | undefined, list: string[]) {
  const n = at?.n ?? 0, found = at?.found ?? 0;
  if (!at || !n || n !== at.moves.length || n > list.length || at.moves.some((m, i) => m !== list[i])) return null;
  const asked = at.asked ?? n;
  return found <= asked ? { n, found, asked } : null;
}

/** A model game left part way, if the game still begins with the moves that were reached and has not ended there. */
export function modelPlace(at: Paused | undefined, line: { uci: string; ask?: string }[]) {
  if (!at) return null;
  const far = at.moves.length, pos = at.n ?? 0, found = at.found ?? 0;
  if (at.fen !== START_FEN || !far || far >= line.length || pos > far || at.moves.some((m, i) => m !== line[i]!.uci)) return null;
  return found <= line.slice(0, far).filter((m) => m.ask).length ? { pos, far, found } : null;
}

type LessonAt = Profile['lessons'][string];

/** Where a lesson is picked up: a finished one gone through again keeps its place separately. */
export const lessonStep = (at: LessonAt | undefined, steps: number) =>
  at ? Math.min((at.done ? at.again : at.step) ?? 0, steps - 1) : 0;

/** What to store on reaching `step`, or null where that would not move the kept place forwards. */
export function lessonPlace(old: LessonAt | undefined, step: number, steps: number, wasDone: boolean): LessonAt | null {
  const kept = wasDone ? old?.again : old?.step;
  if (kept !== undefined && kept >= step) return null;
  return wasDone ? { step: steps - 1, done: true, sub: 0, again: step } : { step, done: false, sub: 0 };
}
