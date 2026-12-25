/** Saving studies, and keeping their review cards in step with the chapters. */
import { newId, today } from './record';
import type { Store, Tx } from './store';
import { posKey } from './chess';
import { chapterFromMoves, cleanText, MAX, positions, type Chapter, type Study } from './study';

export const cardId = (chapterId: string, fen: string) => `s:${chapterId}:${posKey(fen)}`;
export const cardData = (studyId: string, chapterId: string, p: { fen: string; accept: string[]; main: string; comment: string }) =>
  ({ kind: 'opening' as const, openingId: `study:${studyId}/${chapterId}`, ...p });

/** Drops cards for positions a chapter no longer has, and updates the rest. */
function syncCards(tx: Tx, studyId: string, chapterId: string, chapter: Chapter | undefined) {
  const prefix = `s:${chapterId}:`;
  const mine = Object.values(tx.data.cards).filter((c) => c.id.startsWith(prefix));
  if (!mine.length) return;
  const now = chapter ? positions(chapter) : null;
  for (const card of mine) {
    const p = now?.get(card.id.slice(prefix.length));
    if (!p) tx.uncard(card.id);
    else {
      const data = cardData(studyId, chapterId, p);
      if (JSON.stringify(card.data) !== JSON.stringify(data)) tx.card({ ...card, data });
    }
  }
}

export function saveStudy(store: Store, study: Study) {
  return store.commit((tx) => {
    const old = tx.data.studies?.[study.id];
    tx.studies({ ...tx.data.studies, [study.id]: { ...study, updated: Date.now() } });
    for (const before of old?.chapters ?? []) {
      const after = study.chapters.find((c) => c.id === before.id);
      // Unchanged chapters keep the same object, so only edited ones are walked.
      if (after !== before) syncCards(tx, study.id, before.id, after);
    }
  });
}

export function saveChapter(store: Store, studyId: string, chapter: Chapter) {
  const study = store.data.studies?.[studyId];
  if (!study) return Promise.resolve();
  return saveStudy(store, { ...study, chapters: study.chapters.map((c) => (c.id === chapter.id ? chapter : c)) });
}

export function deleteStudy(store: Store, id: string) {
  return store.commit((tx) => {
    const { [id]: gone, ...rest } = tx.data.studies ?? {};
    tx.studies(rest);
    for (const c of gone?.chapters ?? []) syncCards(tx, id, c.id, undefined);
  });
}

/** Adds chapters to a study, or makes a new one with this name. Returns the study id. */
export function addChapters(store: Store, target: { id: string } | { name: string }, chapters: Chapter[]): string {
  const old = 'id' in target ? store.data.studies?.[target.id] : undefined;
  const study: Study = old ?? { id: newId(), name: cleanText('name' in target ? target.name : '', MAX.name) || 'My study', updated: 0, chapters: [] };
  void saveStudy(store, { ...study, chapters: [...study.chapters, ...chapters].slice(0, MAX.chapters) });
  return study.id;
}

export const countTraining = (store: Store) => store.commit((tx) => { today(tx.profile).lines++; });

/** A line waiting to be saved into a study, handed over by another screen. */
export const handover: { chapter: Chapter | null } = { chapter: null };
export function handOver(start: string, main: string[], side: Chapter['side'], branch: { at: number; moves: string[] } | null) {
  handover.chapter = chapterFromMoves(newId(), 'New chapter', side, start, main, branch);
}
