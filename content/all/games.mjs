// Every model game in one list. The first file is the roadmap's core set; the second adds extras.
import base from '../games.mjs';
import more from '../more/games.mjs';

const have = new Set(base.map((g) => g.id));
export default [...base, ...more.filter((g) => !have.has(g.id)).map((g) => ({ ...g, extra: true }))]
  .sort((a, b) => a.level - b.level || Number(!!a.extra) - Number(!!b.extra));
