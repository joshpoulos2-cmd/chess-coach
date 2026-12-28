import { expect, it } from 'vitest';
import { tapHint } from '../src/core/tapHint';
import { tapRule } from '../src/core/tapRule';
import { toBite } from '../src/core/trackBites';
import { loadTracks, unitsIn } from '../src/core/tracks';

// White: king g1, rook a8, pawn a7. Black: king g7, rook a2.
const fen = 'R7/P5k1/8/8/8/8/r5K1/8 w - - 0 1';

it('lets the other colour go where every answer is one colour', () => {
  expect(tapRule({ fen, squares: ['a7', 'a8'] }, 'a2')).toBe("Look at White's pieces here.");
  expect(tapRule({ fen, squares: ['a2'] }, 'a8')).toBe("Look at Black's pieces here.");
});

it('lets a tap on a piece go where the answer is an empty square', () => {
  expect(tapRule({ fen, squares: ['a3', 'b1'] }, 'a2')).toBe('Tap the empty square, not the piece.');
  expect(tapRule({ fen, squares: ['a3'] }, 'a8')).toBe('Tap the empty square, not the piece.');
});

it('counts every other wrong tap', () => {
  expect(tapRule({ fen, squares: ['a8'] }, 'a7'), 'the same colour').toBeNull();
  expect(tapRule({ fen, squares: ['a8'] }, 'd4'), 'an empty square').toBeNull();
  expect(tapRule({ fen, squares: ['a3'] }, 'd4'), 'another empty square').toBeNull();
  expect(tapRule({ fen, squares: ['a8', 'a2'] }, 'g7'), 'answers of both colours').toBeNull();
  expect(tapRule({ fen, squares: ['a8', 'a3'] }, 'a2'), 'a piece and a square').toBeNull();
  expect(tapRule({ fen, squares: ['a8'] }, 'a8'), 'right').toBeNull();
});

it('counts the other colour where choosing the side is the question, and no hint names it', () => {
  const asked = { fen, squares: ['a8'], sides: true };
  expect(tapRule(asked, 'a2')).toBeNull();
  expect(tapHint(asked, 'a2', 1)).not.toMatch(/white/i);
  expect(tapHint(asked, '', 1)).toBe('Look for a piece.');
});

it('knows which lesson questions are about the side', async () => {
  const sides: string[] = [];
  for (const track of await loadTracks()) for (const { unit } of unitsIn(track)) unit.bites.forEach((b, i) => {
    if (b.k !== 'tap' || !b.sides) return;
    sides.push(b.ask);
    expect(toBite(b, `${i}`)).toMatchObject({ sides: true });
  });
  expect(sides.sort()).toEqual([
    'Material is level. Tap the king that is less safe.', 'Tap the knight that is doing less work.', 'Which rook is stuck?',
  ]);
});
