import { expect, it } from 'vitest';
import { wantsAll } from '../src/core/bites';
import { toBite } from '../src/core/trackBites';
import { loadTracks, unitsIn } from '../src/core/tracks';

const COUNT: Record<string, number> = { both: 2, two: 2, three: 3 };

it('asks for one square or for all of them, as its words say', () => {
  expect(wantsAll({ ask: 'Tap a black piece that guards d5.', squares: ['d8', 'e6'] })).toBe(false);
  expect(wantsAll({ ask: 'The pawn is on e4. Tap one of its key squares.', squares: ['d6', 'e6'] })).toBe(false);
  expect(wantsAll({ ask: 'Tap every black piece that guards d5.', squares: ['d8', 'e6'] })).toBe(true);
  expect(wantsAll({ ask: 'Tap the two holes.', squares: ['f6', 'h6'] })).toBe(true);
  expect(wantsAll({ ask: 'Tap the hole.', squares: ['f6'] })).toBe(false);
});

it('names as many squares as the question says', async () => {
  let several = 0;
  for (const track of await loadTracks()) for (const { unit } of unitsIn(track)) for (const b of unit.bites) {
    if (b.k !== 'tap') continue;
    const at = `${unit.id}: ${b.ask}`;
    expect(new Set(b.squares).size, at).toBe(b.squares.length);
    const said = b.ask.match(/\btap (?:all |the |your |White.s |Black.s |both of )*(both|two|three)\b/i)?.[1]?.toLowerCase();
    if (said) expect(b.squares.length, at).toBe(COUNT[said]);
    if (/\btap (every|each|all|both)\b/i.test(b.ask)) expect(b.squares.length, at).toBeGreaterThan(1);
    if (!wantsAll(b)) continue;
    several++;
    // Nobody hunts for more than three, or for "the square" when there are two.
    expect(b.squares.length, at).toBeLessThanOrEqual(3);
    expect(b.ask, at).not.toMatch(/\btap the (square|piece|pawn|file|rank)\b/i);
  }
  expect(several).toBeGreaterThan(20);
});

it('shows the board from the side the words speak to', async () => {
  let named = 0;
  for (const track of await loadTracks()) for (const { unit } of unitsIn(track)) unit.bites.forEach((b, i) => {
    if (!('side' in b) || !b.side) return;
    named++;
    // Only said where it differs from the side to move, and it reaches the player.
    expect(b.fen.split(' ')[1], unit.id).not.toBe(b.side);
    expect(toBite(b, `${unit.id}:${i}`).side).toBe(b.side);
  });
  expect(named).toBe(24);
});
