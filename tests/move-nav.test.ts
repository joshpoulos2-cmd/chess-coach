import { expect, test } from 'vitest';
import { stepSound } from '../src/core/stepSound';

const SANS = ['e4', 'd5', 'exd5', 'Qxd5', 'Bb5+'];

test('a step sounds like the move stepped over, forwards and backwards', () => {
  expect(stepSound(SANS, 2, 3)).toBe('capture');
  expect(stepSound(SANS, 3, 2)).toBe('capture');
  expect(stepSound(SANS, 4, 5)).toBe('check');
  expect(stepSound(SANS, 1, 0)).toBe('move');
});

test('a jump is one plain move, and staying put is silent', () => {
  expect(stepSound(SANS, 0, 5)).toBe('move');
  expect(stepSound(SANS, 5, 2)).toBe('move');
  expect(stepSound(SANS, 3, 3)).toBeNull();
});
