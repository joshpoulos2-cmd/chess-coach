import { expect, test } from 'vitest';
import { replay, START_FEN } from '../src/core/chess';
import { keyPlies, moveTitle, phaseGrade, reviewLine } from '../src/core/reviewSays';
import type { Game, GameReview, MoveClass } from '../src/core/types';

const LINE = 'e2e4 e7e5 g1f3 b8c6 f1c4 f8c5'.split(' ');
const { fens, sans } = replay(START_FEN, LINE);
const game: Game = { id: 'g', t: 1, source: 'bot', white: 'You', black: 'Bot', result: '1-0', userColor: 'white', startFen: START_FEN, moves: LINE };
const made = (grades: Record<number, MoveClass> = {}, cp: number[] = []): GameReview => ({
  evals: fens.map((_, i) => ({ cp: cp[i] ?? 0, mate: null })), accuracy: { white: 80, black: 80 },
  moves: LINE.map((uci, i) => ({ san: sans[i]!, uci, best: '', bestSan: '', cls: grades[i] ?? 'good', drop: grades[i] ? 30 : 0, accuracy: 80, note: '' })),
});

test('the top of the review gives the result and the best of your moves', () => {
  expect(reviewLine(game, made({ 4: 'brilliant' }), fens)).toBe('You won in 3 moves. Bc4 was brilliant.');
  expect(reviewLine(game, made(), fens)).toBe('You won in 3 moves. The review found no mistakes or blunders in your moves.');
});

test('a loss names the move where it turned', () => {
  const line = reviewLine({ ...game, result: '0-1' }, made({ 4: 'blunder' }, [0, 0, 0, 0, 0, -900, -900]), fens);
  expect(line).toContain('You lost, and move 3 is where it turned.');
});

test('a game of two other people is told by name', () => {
  expect(reviewLine({ ...game, source: 'pgn', white: 'Ann' }, made(), fens)).toBe('Ann won in 3 moves.');
});

test('the key moments hold your mistakes and not the opponent\'s quiet ones', () => {
  expect(keyPlies(game, made({ 2: 'mistake' }), fens)).toContain(3);
});

test('titles are sentences', () => {
  expect(moveTitle('Nf6', 'mistake')).toBe('Nf6 is a mistake');
  expect(moveTitle('Qxf3', 'best')).toBe('Qxf3 is best');
});

test('a part of the game gets one grade, or none', () => {
  expect(phaseGrade([99, 98, 97, 99, 98], false)).toBe('best');
  expect(phaseGrade([65, 65, 65, 65, 65], false)).toBe('inaccuracy');
  expect(phaseGrade([99, 99, 99, 99], false)).toBeNull();
  expect(phaseGrade([99, 99, 99, 99, 99], true)).toBeNull();
});
