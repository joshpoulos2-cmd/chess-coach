import { expect, test } from 'vitest';
import { replay, START_FEN } from '../src/core/chess';
import { ENOUGH, playedLike } from '../src/core/played';
import { analyseGame } from '../src/core/review';
import type { GameReview, MoveClass } from '../src/core/types';

const LINE = 'e2e4 e7e5 g1f3 b8c6 f1c4 f8c5 c2c3 g8f6 d2d3 d7d6 e1g1 e8g8 f1e1 a7a6 a2a4 c5a7 h2h3 h7h6 b1d2 f8e8 b2b4 c8e6'.split(' ');
const { fens } = replay(START_FEN, LINE);
/** Every move of White gives `white` away, every move of Black `black`; the game stands at `cp`. */
const made = (white: number, black: number, cp = 20): GameReview => ({
  evals: fens.map(() => ({ cp, mate: null })), accuracy: { white: 80, black: 80 },
  moves: LINE.map((uci, i) => ({ san: uci, uci, best: '', bestSan: '', cls: 'good' as MoveClass, drop: i % 2 ? black : white, accuracy: 80, note: '' })),
});
const like = (review: GameReview, side: 'w' | 'b' = 'w', more = {}) => playedLike({ review, fens, side, rating: 1000, ...more })!;

test('better moves read as a stronger game, on a round number', () => {
  const [sharp, usual, poor] = [0.5, 4, 14].map((d) => like(made(d, 5)));
  expect(sharp!).toBeGreaterThan(usual!);
  expect(usual!).toBeGreaterThan(poor!);
  expect(sharp! % 50).toBe(0);
});

test('one game never moves far from the rating you came with, and further when that was unsure', () => {
  const best = like(made(0, 5));
  expect(best).toBeGreaterThan(1050);
  expect(best).toBeLessThanOrEqual(1600);
  expect(like(made(0, 5), 'w', { rd: 300 })).toBeGreaterThanOrEqual(best);
});

test('each side is judged by its own moves', () => {
  const r = made(0.5, 14);
  expect(like(r, 'w')).toBeGreaterThan(like(r, 'b'));
});

test('a move taken back counts as it was first played', () => {
  const r = made(1, 5);
  const tries = fens.filter((_, i) => i % 2 === 0).slice(0, 8).map((fen) => ({ fen, uci: 'a2a3', cp: 20, drop: 30 }));
  expect(like({ ...r, tries })).toBeLessThan(like(r));
  // Only the first try at a position, and only your own.
  const second = [...tries, ...tries.map((t) => ({ ...t, drop: 0 }))];
  expect(like({ ...r, tries: second })).toBe(like({ ...r, tries }));
  expect(like({ ...r, tries }, 'b')).toBe(like(r, 'b'));
});

test('a move the app showed counts for nothing', () => {
  const r = made(2, 5);
  r.moves[0]!.drop = 60;
  expect(like(r, 'w', { helped: [fens[0]!] })).toBeGreaterThanOrEqual(like(r));
  expect(playedLike({ review: r, fens, side: 'w', rating: 1000, helped: fens })).toBeNull();
});

test('a game decided early says nothing', () => {
  expect(playedLike({ review: made(1, 1, 900), fens, side: 'w', rating: 1000 })).toBeNull();
  const short = made(1, 1);
  short.moves = short.moves.slice(0, 2 * ENOUGH - 2);
  expect(playedLike({ review: short, fens, side: 'w', rating: 1000 })).toBeNull();
});

test('the review looks at moves taken back, leaving out one that was never legal', async () => {
  const engine = { analyse: async (fen: string) => ({ cp: fen.includes(' b ') ? -150 : 0, mate: null, best: 'e2e4', lines: [{ pv: ['e2e4'], cp: 0, mate: null }] }) } as never;
  const seen: number[] = [];
  const r = await analyseGame(engine, START_FEN, LINE.slice(0, 2), () => false, (d, t) => seen.push(d / t), new AbortController().signal,
    { tries: [{ fen: START_FEN, uci: 'f2f3' }, { fen: START_FEN, uci: 'e2e5' }] });
  expect(r.tries).toHaveLength(1);
  expect(r.tries![0]).toMatchObject({ uci: 'f2f3', cp: 0 });
  expect(r.tries![0]!.drop).toBeGreaterThan(10);
  expect(seen.at(-1)).toBe(1);
});
