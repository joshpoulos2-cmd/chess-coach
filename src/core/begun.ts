/**
 * Units that have been begun and not finished, kept in the profile (and so in backups) for as long as it takes.
 * The place is written after each finished step. It is deleted when the unit is finished.
 */
import type { Bite, BuildOptions } from './bites';
import type { Store } from './store';
import type { BegunUnit, LessonPlace, Profile } from './types';

export type Mode = BuildOptions['mode'];
export const KEEP_BEGUN = 40;
/** A test is kept beside the unit, under the unit's own key (the one its crowns are kept under). */
export const checkKey = (key: string) => `${key}:check`;
export const finishedKeys = (keys: string[]) => keys.flatMap((k) => [k, checkKey(k)]);

/** How far a begun unit is. A begun test is not shown. */
export function placeOf(p: Profile, key: string): { done: number; of: number; t: number } | null {
  const e = p.begun?.[key];
  return e ? { done: e.at.cleared, of: e.of, t: e.t } : null;
}

export function dropBegun(store: Store, keys: string[]) {
  const gone = keys.filter((k) => store.data.profile.begun?.[k]);
  if (!gone.length) return Promise.resolve();
  return store.commit((tx) => {
    tx.profile.begun = Object.fromEntries(Object.entries(tx.profile.begun ?? {}).filter(([k]) => !gone.includes(k)));
  });
}

const newest = (all: Record<string, BegunUnit>) =>
  Object.fromEntries(Object.entries(all).sort((a, b) => b[1].t - a[1].t).slice(0, KEEP_BEGUN));

/**
 * What a question asks, without its wording, so that a unit reworded or reordered by an update still knows
 * which have been answered.
 */
export function biteKey(b: Bite): string {
  switch (b.k) {
    case 'watch': return `watch ${b.fen} ${b.uci}`;
    // A question is the same one asked, played or read, so that switching quizzes does not ask it again.
    case 'move': return b.quiz === undefined ? `move ${b.fen} ${b.uci}` : `choice ${b.fen} ${b.quiz}`;
    case 'note': return `choice ${b.fen} ${b.answer}`;
    case 'two': return `two ${b.first.fen} ${b.first.uci} ${b.second.uci}`;
    case 'show': return `show ${b.fen} ${b.arrows.join()} ${b.marks.join()}`;
    case 'line': return `line ${b.fen} ${b.moves.map((m) => m.uci).join()}`;
    case 'play': return `play ${b.fen} ${b.goal}`;
    case 'choice': return `choice ${b.fen} ${b.options[b.answer]}`;
    case 'tap': return `tap ${b.fen} ${[...b.squares].sort().join()}`;
    case 'setup': return `setup ${b.fen} ${b.pieces.map((p) => p.piece + p.to).join()}`;
    case 'punish': return `punish ${b.fen} ${b.best.join()}`;
    case 'speed': return 'speed';
  }
}

/** The same numbers again for the same seed. */
export function seeded(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Tells whether a rebuilt queue is the one that was saved. */
function print(bites: Bite[]) {
  let h = 2166136261;
  for (const c of JSON.stringify(bites)) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
  return h >>> 0;
}

function fits(at: LessonPlace, bites: Bite[]) {
  const ids = new Set(bites.map((b) => `${b.id}~`));
  return at.again.every((id) => ids.has(id)) && at.index < bites.length + at.again.length && at.cleared <= bites.length;
}

/** The content changed: answered questions go to the front as done, then those waiting to come back, then the rest. */
function carry(e: BegunUnit, built: Bite[]): { bites: Bite[]; from: LessonPlace } {
  const rest = [...built];
  const take = (keys: string[]) => keys.flatMap((k) => {
    const i = rest.findIndex((b) => biteKey(b) === k);
    return i < 0 ? [] : rest.splice(i, 1);
  });
  const done = take(e.done);
  const missed = take(e.missed);
  // Something has to be left to finish on.
  if (!rest.length && !missed.length && done.length) rest.push(done.pop()!);
  return {
    bites: [...done, ...missed, ...rest],
    from: {
      again: missed.map((b) => `${b.id}~`), index: done.length + missed.length, cleared: done.length,
      tally: e.at.tally, counted: '', slips: 0, misses: 0, sub: 0,
    },
  };
}

export interface Lesson {
  mode: Mode;
  bites: Bite[];
  from: LessonPlace | null;
  /** `queue` is the bites followed by those coming back. Writes only when something was finished or got wrong. */
  save: (at: LessonPlace, queue: Bite[]) => void;
  /** The unit is over, or is to be begun again: forgets the place and saves no more. */
  end: () => Promise<void>;
}

const mark = (a: LessonPlace) => [a.index, a.cleared, a.counted, a.again.length, a.slips, !!a.shown, a.misses, a.sub, a.tally.asked].join('|');

/** The queue for a unit: the one that was under way, or a new one. */
export function openUnit(
  store: Store, key: string, mode: Mode, build: (mode: Mode, rng: () => number) => Bite[],
  fresh = Math.floor(Math.random() * 4294967296),
): Lesson {
  const e = store.data.profile.begun?.[key];
  let seed = fresh;
  let bites: Bite[] = [];
  let from: LessonPlace | null = null;
  if (e) {
    seed = e.seed;
    mode = e.mode;
    const built = build(mode, seeded(seed));
    if (e.print === print(built) && fits(e.at, built)) [bites, from] = [built, e.at];
    else if (built.length) ({ bites, from } = carry(e, built));
  } else bites = build(mode, seeded(seed));
  const made = print(bites);
  let last = from ? mark(from) : '';
  let over = false;
  return {
    mode, bites, from,
    save(at, queue) {
      const now = mark(at);
      const untouched = !at.index && !at.cleared && !at.counted && !at.slips && !at.misses && !at.sub;
      if (over || untouched || now === last) return;
      last = now;
      // Answered: everything passed, the one on the board too if it has been scored. Some of those come back.
      const passed = at.counted === queue[at.index]?.id ? at.index + 1 : at.index;
      const waiting = new Set(queue.slice(Math.max(passed, bites.length)).map((b) => b.id.replace(/~$/, '')));
      const before = bites.slice(0, passed);
      const entry: BegunUnit = {
        t: Date.now(), mode, seed, print: made, of: bites.length,
        done: before.filter((b) => !waiting.has(b.id)).map(biteKey),
        missed: before.filter((b) => waiting.has(b.id)).map(biteKey),
        at: structuredClone(at),
      };
      void store.commit((tx) => { tx.profile.begun = newest({ ...tx.profile.begun, [key]: entry }); });
    },
    end() {
      over = true;
      return dropBegun(store, [key]);
    },
  };
}
