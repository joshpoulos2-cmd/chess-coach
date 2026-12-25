import type { Opening } from '#openings';
import { dayKey } from './stats';
import type { Profile } from './types';

export const lineKey = (openingId: string, index: number) => `${openingId}/${index}`;
export const mastery = (p: Profile, openingId: string, index: number) =>
  Math.min(1, (p.lines[lineKey(openingId, index)]?.streak ?? 0) / 3);

export type Reply = 'e4' | 'd4' | 'other';
/** What a Black opening answers: the content tag, else the first move of its first line. */
export function openingVs(o: Opening): Reply {
  if (o.vs) return o.vs;
  const first = o.lines[0]?.pgn.replace(/\{[^}]*\}/g, ' ').replace(/\d+\.+/g, ' ').trim().split(/\s+/)[0];
  return first === 'e4' || first === 'd4' ? first : 'other';
}

/** A gap a repertoire can fill. 'black' means any Black opening. */
export type Slot = 'white' | 'black' | 'e4' | 'd4' | 'other';
export const SLOT_WORDS: Record<Slot, string> = {
  white: 'a White opening', black: 'a Black opening', e4: 'a reply to e4', d4: 'a reply to d4', other: 'a reply to other first moves',
};
export const fits = (o: Opening, slot: Slot) =>
  slot === 'white' ? o.side === 'white' : o.side === 'black' && (slot === 'black' || openingVs(o) === slot);
export const stageSlots = (stage: number): Slot[] => (stage === 1 ? ['white', 'black'] : ['white', 'e4', 'd4']);

export const learnedAny = (p: Profile, o: Opening) => o.lines.some((_, i) => p.lines[lineKey(o.id, i)]?.learned);
const unlearned = (p: Profile, o: Opening) => o.lines.findIndex((_, i) => !p.lines[lineKey(o.id, i)]?.learned);

/** Stage 1 counts any learned line; later stages want it in the repertoire. */
export const unmetSlots = (p: Profile, openings: Opening[], stage: number) =>
  stageSlots(stage).filter((s) =>
    !openings.some((o) => fits(o, s) && (stage === 1 || p.repertoire.includes(o.id)) && learnedAny(p, o)));

/** Gaps worth suggesting: the goal's slots, and from Stage 3 an answer to other first moves. */
export const gapSlots = (p: Profile, openings: Opening[], stage: number): Slot[] => {
  const covered = openings.some((o) => fits(o, 'other') && p.repertoire.includes(o.id) && learnedAny(p, o));
  return [...unmetSlots(p, openings, stage), ...(stage >= 3 && !covered ? ['other' as const] : [])];
};

/** Closest to the player's level, preferring ones that are not above it. */
export function recommend(openings: Opening[], level: number, ok: (o: Opening) => boolean): Opening | null {
  const rank = (o: Opening) =>
    (o.level > level ? 100 : 0) + Math.abs(o.level - level) * 10 + (o.side === 'black' && openingVs(o) !== 'e4' ? 1 : 0);
  return openings.filter(ok).sort((a, b) => rank(a) - rank(b))[0] ?? null;
}

export interface OpeningTask {
  opening: Opening;
  index: number;
  mode: 'learn' | 'practise';
  /** The repertoire gap this fills, if any. */
  need?: Slot;
}

/** Today's opening work: fill a gap, else learn the next repertoire line, else practise the weakest. */
export function openingTask(
  p: Profile, openings: Opening[], stage: number, level: number, now = Date.now(),
): OpeningTask | null {
  const mine = p.repertoire.flatMap((id) => openings.find((o) => o.id === id) ?? []);
  const unmet = gapSlots(p, openings, stage);
  const learn = (o: Opening | null | undefined, need?: Slot): OpeningTask | null =>
    o && unlearned(p, o) >= 0 ? { opening: o, index: unlearned(p, o), mode: 'learn', need } : null;
  const suggest = (slot: Slot) =>
    learn(recommend(openings, level, (o) => fits(o, slot) && !p.repertoire.includes(o.id) && unlearned(p, o) >= 0), slot);

  // Learning and recall alternate: a line learned on an earlier day and not yet recalled comes first.
  const today = dayKey(now);
  const fresh = mine.flatMap((o) => o.lines.flatMap((_, i) => {
    const line = p.lines[lineKey(o.id, i)];
    return line?.learned && line.streak === 0 && dayKey(line.last ?? 0) < today
      ? [{ opening: o, index: i, last: line.last ?? 0 }] : [];
  })).sort((a, b) => a.last - b.last)[0];
  if (fresh) return { opening: fresh.opening, index: fresh.index, mode: 'practise' };

  if (mine.length) {
    for (const s of unmet) {
      const task = learn(mine.find((o) => fits(o, s) && unlearned(p, o) >= 0), s);
      if (task) return task;
    }
    for (const s of unmet) {
      if (mine.some((o) => fits(o, s))) continue;
      const task = suggest(s);
      if (task) return task;
    }
    const next = learn(mine.find((o) => unlearned(p, o) >= 0));
    if (next) return next;
  } else {
    // Alternate colours: whichever side has fewer learned lines goes next.
    const count = (side: 'white' | 'black') => openings.filter((o) => o.side === side)
      .reduce((n, o) => n + o.lines.filter((_, i) => p.lines[lineKey(o.id, i)]?.learned).length, 0);
    const white = count('white') <= count('black');
    const black = unmet.find((s) => s !== 'white') ?? 'black';
    const task = suggest(white ? 'white' : black) ?? suggest(white ? black : 'white')
      ?? learn(openings.find((o) => unlearned(p, o) >= 0));
    if (task) return task;
  }

  const learnedLines = (list: Opening[]) => list.flatMap((o) => o.lines.flatMap((_, i) => {
    const line = p.lines[lineKey(o.id, i)];
    return line?.learned ? [{ opening: o, index: i, m: mastery(p, o.id, i), last: line.last ?? 0 }] : [];
  }));
  const own = learnedLines(mine);
  const pick = (own.length ? own : learnedLines(openings)).sort((a, b) => a.m - b.m || a.last - b.last)[0];
  return pick ? { opening: pick.opening, index: pick.index, mode: 'practise' } : null;
}
