// Every lesson in one list. The first file is the roadmap's core path; the second adds extras.
import base from '../lessons.mjs';
import * as more from '../more/lessons.mjs';

const listed = more.courses ?? [];
const tag = (l) => ({ ...l, course: l.course ?? more.courseOf?.[l.id] ?? 'other' });
const have = new Set(base.map((l) => l.id));
const all = [...base.map(tag), ...more.default.filter((l) => !have.has(l.id)).map((l) => ({ ...tag(l), extra: true }))]
  // By level, core before extras, otherwise in file order.
  .sort((a, b) => a.level - b.level || Number(!!a.extra) - Number(!!b.extra));

const known = new Set(listed.map((c) => c.id));
for (const l of all) if (!known.has(l.course)) l.course = 'other';
export const courses = all.some((l) => l.course === 'other')
  ? [...listed, { id: 'other', name: 'More lessons', blurb: 'Lessons that fit no other course.' }]
  : listed;
export default all;
