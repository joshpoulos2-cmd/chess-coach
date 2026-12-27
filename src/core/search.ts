import bots from '#bots';
import endgames from '#endgames';
import games from '#games';
import glossary from '#glossary';
import lessons, { courses } from '#lessons';
import openings from '#openings';
import patterns from '#patterns';
import { unitsIn, type Track } from './tracks';

export const KINDS = {
  lesson: 'Lessons', unit: 'Course lessons', opening: 'Openings', endgame: 'Endgames', pattern: 'Checkmate patterns',
  game: 'Model games', bot: 'Opponents', term: 'Glossary',
};
export type Kind = keyof typeof KINDS;
export interface Item { kind: Kind; id: string; title: string; sub: string; /** Extra words to find it by. */ words: string }

export function buildIndex(tracks: Track[] = []): Item[] {
  const course = new Map(courses.map((c) => [c.id, c.name]));
  return [
    ...lessons.map((l): Item => ({
      kind: 'lesson', id: l.id, title: l.title, sub: course.get(l.course ?? '') ?? 'Lesson',
      words: `${course.get(l.course ?? '') ?? ''} ${l.steps.flatMap((s) => (s.k === 'drill' ? s.themes : [])).join(' ')}`,
    })),
    ...tracks.flatMap((t) => unitsIn(t).map(({ unit, section }): Item => ({
      kind: 'unit', id: `${t.id}/${unit.id}`, title: unit.title, sub: `${t.name}: ${section.title}`,
      words: `${t.name} ${section.title} ${unit.can}`,
    }))),
    ...openings.map((o): Item => ({
      kind: 'opening', id: o.id, title: o.name, sub: o.side === 'white' ? 'As White' : 'As Black',
      words: `${o.tag} ${o.lines.map((l) => l.name).join(' ')}`,
    })),
    ...endgames.map((e): Item => ({ kind: 'endgame', id: e.id, title: e.title, sub: e.goal === 'win' ? 'Win it' : 'Draw it', words: `endgame ${e.group ?? ''} ${e.idea}` })),
    ...patterns.map((p): Item => ({ kind: 'pattern', id: p.id, title: p.name, sub: 'Checkmate pattern', words: `checkmate ${p.idea}` })),
    ...games.map((g): Item => ({ kind: 'game', id: g.id, title: g.title, sub: `${g.white} vs ${g.black}, ${g.year}`, words: `${g.white} ${g.black} ${g.year} ${g.idea}` })),
    ...bots.map((b): Item => ({ kind: 'bot', id: b.id, title: b.name, sub: `Elo ${b.elo}`, words: `opponent bot ${b.style} ${b.blurb}` })),
    ...glossary.map((t): Item => ({ kind: 'term', id: t.term, title: t.term, sub: t.meaning, words: '' })),
  ];
}

const plain = (s: string) => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f'’]/g, '').replace(/[^a-z0-9]+/g, ' ').trim();
/** Short words must start a word, so "pin" does not find "opening". */
const has = (text: string, q: string) => (q.length >= 4 ? text.includes(q) : ` ${text}`.includes(` ${q}`));

/** Items matching every word of the query, best first: title matches before description matches. */
export function search(index: Item[], query: string): Item[] {
  const q = plain(query);
  if (!q) return [];
  const words = q.split(' ');
  return index.flatMap((item) => {
    const title = plain(item.title);
    const all = `${title} ${plain(item.words)}`;
    if (!words.every((w) => has(all, w))) return [];
    const rank = title === q ? 0 : title.startsWith(q) ? 1 : words.every((w) => has(title, w)) ? 2 : 3;
    return [{ item, rank }];
  }).sort((a, b) => a.rank - b.rank).map((x) => x.item);
}
