import { expect, it } from 'vitest';
import { posKey, replay, START_FEN } from '../src/core/chess';
import { isBook, type Eco } from '../src/core/eco';
import names from '../public/data/eco.json';

const eco = names as unknown as Eco;
const after = (...moves: string[]) => isBook(eco, posKey(replay(START_FEN, moves).fens.at(-1)!));

it('calls sound openings Book, and not the bad habits that happen to have names', () => {
  expect(after('e2e4', 'e7e5', 'g1f3', 'b8c6', 'f1c4')).toBe(true); // Italian
  expect(after('e2e4', 'e7e5', 'f2f4')).toBe(true); // King's Gambit
  expect(after('f2f3')).toBe(false); // Barnes
  expect(after('g2g4')).toBe(false); // Grob
  expect(after('e2e4', 'e7e5', 'd1h5')).toBe(false); // the early queen raid
  expect(after('e2e4', 'e7e5', 'g1f3', 'f7f6')).toBe(false); // Damiano
});
