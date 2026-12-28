import { describe, expect, it } from 'vitest';
import { arrive, listsLessons, listsPuzzles, stepsBack, way, type Trail } from '../src/core/trail';

const empty: Trail = { at: -1, routes: [] };
/** `>route` replaces the entry on show, as `go(route, true)` does. */
const walk = (...routes: string[]) => routes.reduce((t, r) => arrive(t, r.replace('>', ''), undefined, r.startsWith('>')), empty);
const arrow = (t: Trail, lists = listsLessons) => {
  const k = stepsBack(t, t.routes[t.at] ?? '', lists);
  return k ? t.routes[t.at - k] : null;
};

describe('the arrow of a lesson', () => {
  it('has nothing to go back to when opened from Home, so goes to the fallback', () => {
    expect(arrow(walk('/today', '/drill/a'))).toBeNull();
    expect(arrow(walk('/today', '/drill/a', '>/drill/b'))).toBeNull();
  });
  it('goes to Learn, a track or an opening, wherever it was opened from', () => {
    expect(arrow(walk('/learn', '/drill/a'))).toBe('/learn');
    expect(arrow(walk('/learn', '/track/t', '/drill/a'))).toBe('/track/t');
    expect(arrow(walk('/learn', '/path/o', '/unit/o/1'))).toBe('/path/o');
  });
  it('is not led into a lesson by Next, or by the longer version and Next', () => {
    expect(arrow(walk('/learn', '/drill/a', '>/drill/b', '>/drill/c'))).toBe('/learn');
    const t = walk('/track/t', '/drill/a', '/lesson/x', '>/lesson/y');
    expect([arrow(t), stepsBack(t, '/lesson/y', listsLessons)]).toEqual(['/track/t', 2]);
  });
  it('knows its place going back and forward, and after a reload', () => {
    const t = walk('/learn', '/drill/a', '/lesson/x');
    const behind = arrive(t, '/drill/a', 1, false);
    expect([behind.at, behind.routes]).toEqual([1, t.routes]);
    expect(arrow(behind)).toBe('/learn');
    expect(arrow(arrive({ at: -1, routes: t.routes }, '/lesson/x', 2, false))).toBe('/learn');
    // A new screen from behind loses what was ahead.
    expect(arrive(behind, '/play', undefined, false).routes).toEqual(['/learn', '/drill/a', '/play']);
  });
  it('gives up with the list lost, as when the app was closed, or not fitting the screen', () => {
    const lost = arrive(empty, '/drill/a', 3, false);
    expect(arrow(lost)).toBeNull();
    expect(stepsBack(empty, '/drill/a', listsLessons)).toBeNull();
    expect(stepsBack(walk('/learn', '/drill/a'), '/drill/b', listsLessons)).toBeNull();
  });
  it('goes to the Puzzles page from pattern practice', () => {
    expect(arrow(walk('/puzzles', '/puzzles/train', '>/puzzles/theme/pin/first'), listsPuzzles)).toBe('/puzzles');
    expect(arrow(walk('/today', '/puzzles/train/pin'), listsPuzzles)).toBeNull();
  });
});

it('says which side the next screen comes in from', () => {
  const at = (...routes: string[]) => routes.reduce<Trail>((t, r) => arrive(t, r, undefined, false), { at: -1, routes: [] });
  expect(way({ at: -1, routes: [] }, at('/'))).toBe('fade');
  expect(way(at('/learn'), at('/learn', '/learn/openings'))).toBe('forward');
  const deep = at('/learn', '/learn/openings');
  expect(way(deep, arrive(deep, '/learn', 0, false))).toBe('back');
  expect(way(at('/'), at('/', '/puzzles'))).toBe('fade');
  expect(way(at('/puzzles'), at('/puzzles', '/learn'))).toBe('fade');
  expect(way(deep, arrive(deep, '/learn/games', undefined, true))).toBe('fade');
});
