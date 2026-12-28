import { expect, test } from 'vitest';
import { near } from '../src/core/near';
import { read } from 'chessground/fen';

const START = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR';
const slides = (a: string, b: string) => near(read(a), read(b));

test('a move, a capture, castling and two moves taken back all slide', () => {
  expect(slides(START, 'rnbqkbnr/pppppppp/8/8/4P3/8/PPPP1PPP/RNBQKBNR')).toBe(true);
  expect(slides('rnbqkbnr/ppp1pppp/8/3p4/4P3/8/PPPP1PPP/RNBQKBNR', 'rnbqkbnr/ppp1pppp/8/3P4/8/8/PPPP1PPP/RNBQKBNR')).toBe(true);
  expect(slides('4k3/8/8/8/8/8/8/4K2R', '4k3/8/8/8/8/8/8/5RK1')).toBe(true);
  expect(slides('rnbqkbnr/pppp1ppp/8/4p3/4P3/8/PPPP1PPP/RNBQKBNR', START)).toBe(true);
});

test('another position altogether does not', () => {
  expect(slides(START, '6k1/5ppp/8/8/8/8/5PPP/4R1K1')).toBe(false);
  expect(slides('r1bq1rk1/ppp2ppp/2np1n2/2b1p3/2B1P3/2NP1N2/PPP2PPP/R1BQ1RK1', '2r3k1/5ppp/p7/1p6/3P4/P4N2/1P3PPP/3R2K1')).toBe(false);
});

test('the same position laid out again slides back', () => expect(slides(START, START)).toBe(true));
