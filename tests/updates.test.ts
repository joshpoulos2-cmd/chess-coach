import { expect, it } from 'vitest';
import { mayUpdate } from '../src/core/updates';

it('puts a new version in only where nothing is under way', () => {
  for (const calm of ['', '#/', '#/today', '#/home', '#/puzzles', '#/play', '#/learn', '#/more']) expect(mayUpdate(calm, null, 1e12)).toBe(true);
  for (const busy of ['#/game', '#/friend/play', '#/puzzles/train', '#/drill/attack-count', '#/play/bots', '#/analysis/x']) expect(mayUpdate(busy, null, 1e12)).toBe(false);
});
it('cannot loop', () => {
  expect(mayUpdate('#/', String(1e12 - 60_000), 1e12)).toBe(false);
  expect(mayUpdate('#/', String(1e12 - 11 * 60_000), 1e12)).toBe(true);
});
