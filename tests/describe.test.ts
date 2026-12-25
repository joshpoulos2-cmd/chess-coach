import { expect, test } from 'vitest';
import { describeBoard } from '../src/core/describe';

test('a position is read piece by piece', () => {
  expect(describeBoard('6k1/5ppp/8/8/8/8/8/R5KR b - - 0 1', ['a2', 'a1'], [{ from: 'a1', to: 'a8' }, { from: 'g8' }])).toBe(
    'Chess board. Black to move. White: king g1; rooks a1 and h1. Black: king g8; pawns f7, g7 and h7. Last move: a2 to a1. Arrow from a1 to a8. g8 is circled.');
  expect(describeBoard('8/8/8/8/8/8/8/8 w - - 0 1')).toBe('Empty board.');
});
