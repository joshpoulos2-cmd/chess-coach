import { expect, test } from 'vitest';
import { lossOnAbandon, movesMade } from '../src/core/record';
import type { CurrentGame } from '../src/core/types';

const START = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1';
const game = (o: Partial<CurrentGame>): CurrentGame =>
  ({ id: 'g', startedAt: 0, userColor: 'white', botElo: 1000, coach: false, rated: false, startFen: START, moves: [], ...o });
const six = ['e2e4', 'e7e5', 'g1f3', 'b8c6', 'f1c4', 'f8c5'];

test('your moves count in unrated games, so undo and resign keep working after a hint', () => {
  expect(movesMade(game({ moves: six }))).toBe(3);
  expect(movesMade(game({ moves: six, userColor: 'black' }))).toBe(3);
  expect(lossOnAbandon(game({ moves: six }))).toBe(false);
  expect(lossOnAbandon(game({ moves: six, rated: true }))).toBe(true);
});
test('moves given by a repertoire line are not yours', () => {
  expect(movesMade(game({ moves: six, from: 6 }))).toBe(0);
  expect(movesMade(game({ moves: [...six, 'd2d3', 'd7d6'], from: 6 }))).toBe(1);
});
