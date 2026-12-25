import { expect, it } from 'vitest';

// The app skips a lesson file that fails to load, so a broken one would only show as missing lessons.
const files = import.meta.glob<{ default: { sections?: { units: { id: string; bites: unknown[] }[] }[] } }>('../content/tracks/*.mjs');

it('loads every lesson file, with no unit id used twice', async () => {
  const ids: string[] = [];
  for (const [path, load] of Object.entries(files)) {
    const d = (await load()).default;
    const units = (Array.isArray(d) ? d : d.sections ?? []).flatMap((s: { units: { id: string; bites: unknown[] }[] }) => s.units);
    expect(units.length, path).toBeGreaterThan(0);
    for (const u of units) expect(u.bites.length, u.id).toBeGreaterThan(3);
    ids.push(...units.map((u) => u.id));
  }
  expect(Object.keys(files).length).toBeGreaterThan(7);
  expect(new Set(ids).size).toBe(ids.length);
});
