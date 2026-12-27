import { describe, expect, it } from 'vitest';
import { playedOut, untouched } from '../src/core/puzzle';

const fresh = { status: 'your', moved: false, hint: 0, reported: false };

describe('the last puzzle again', () => {
  it('is offered only while the new one is untouched', () => {
    expect([untouched(fresh), untouched({ ...fresh, status: 'waiting' })]).toEqual([true, true]);
    expect(untouched({ ...fresh, moved: true })).toBe(false);
    expect(untouched({ ...fresh, hint: 1 })).toBe(false);
    expect(untouched({ ...fresh, reported: true })).toBe(false);
    for (const status of ['good', 'wrong', 'solved', 'showing']) expect(untouched({ ...fresh, status })).toBe(false);
  });
  it('opens with its whole line played', () => {
    const run = playedOut({ id: 'p', fen: '6k1/5ppp/8/8/8/8/r4PPP/1R4K1 b - - 0 1', moves: ['a2a8', 'b1b8'], rating: 800, themes: [] });
    expect([run.solved, run.index >= 2, run.failed, run.usedHelp]).toEqual([true, true, false, false]);
  });
});
