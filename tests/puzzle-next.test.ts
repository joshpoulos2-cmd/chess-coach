import { describe, expect, it } from 'vitest';
import { lessonFirst } from '../src/core/puzzleNext';
import { defaultProfile } from '../src/core/store';

describe('what Solve puzzles opens', () => {
  it('is the lesson for the pattern the trail calls next, while it is new', () => {
    expect(lessonFirst(defaultProfile(), false)).toBe('mateIn1');
    expect(lessonFirst({ ...defaultProfile(), pathPoints: 60 }, false)).toBe('hangingPiece');
  });
  it('is straight to puzzles once seen, tried, taught or half done', () => {
    const p = defaultProfile();
    expect(lessonFirst({ ...p, seenThemes: ['mateIn1'] }, false)).toBeUndefined();
    expect(lessonFirst({ ...p, themes: { mateIn1: { elo: 1000, n: 2, ok: 1 } } }, false)).toBeUndefined();
    expect(lessonFirst({ ...p, pending: { id: 'x', fen: '', moves: [], rating: 1000, themes: [] } }, false)).toBeUndefined();
    expect(lessonFirst(p, true)).toBeUndefined();
  });
});
