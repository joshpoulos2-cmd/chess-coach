import { describe, expect, it } from 'vitest';
import { PRACTICE_IDS, practiceFor } from '../src/core/practiceFor';
import { THEMES } from '../src/core/themes';
import { loadTracks, unitsIn } from '../src/core/tracks';

const files = import.meta.glob<unknown>('../public/data/puzzles/*.json', { eager: true, import: 'default' });
const read = (name: string) => files[`../public/data/puzzles/${name}`];

describe('the puzzles offered after a lesson', () => {
  it('names only lessons that exist', async () => {
    const all = (await loadTracks()).flatMap(unitsIn);
    const sections = new Set(all.map((u) => u.section.id)), units = new Set(all.map((u) => u.unit.id));
    expect(PRACTICE_IDS.sections.filter((id) => !sections.has(id))).toEqual([]);
    expect(PRACTICE_IDS.units.filter((id) => !units.has(id))).toEqual([]);
  });

  it('only offers themes with puzzles enough at every level, and says how many lessons have one', async () => {
    const all = (await loadTracks()).flatMap(unitsIn);
    const offered = all.map((u) => practiceFor(u.unit.id, u.section.id)).filter((t): t is string => !!t);
    const index = read('index.json') as { themes: string[]; bands: [number, number][] };
    const puzzles = index.bands.flatMap(([b]) => read(`${b}.json`) as [string, string, string, number, number[]][]);
    for (const theme of new Set(offered)) {
      expect(THEMES[theme], theme).toBeTruthy();
      const at = puzzles.filter((p) => p[4].includes(index.themes.indexOf(theme))).map((p) => p[3]);
      for (let level = 800; level <= 1800; level += 50) expect(at.filter((r) => Math.abs(r - level) <= 200).length, `${theme} at ${level}`).toBeGreaterThanOrEqual(60);
    }
    console.log(`${offered.length} of ${all.length} lessons have puzzles`);
    expect(offered.length).toBeGreaterThan(140);
  });
});
