// Every model game in one list. The first file is the roadmap's core set; the second adds extras.
import base from '../games.mjs';
import more from '../more/games.mjs';
import themes from '../game-themes.mjs';

const have = new Set(base.map((g) => g.id));
const themeOf = new Map(themes.flatMap((t) => t.ids.map((id) => [id, t.name])));
export const themeNames = themes.map((t) => t.name);
export default [...base, ...more.filter((g) => !have.has(g.id)).map((g) => ({ ...g, extra: true }))]
  .map((g) => ({ ...g, theme: themeOf.get(g.id) }))
  .sort((a, b) => a.level - b.level || Number(!!a.extra) - Number(!!b.extra));
