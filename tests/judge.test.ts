import { describe, expect, it } from 'vitest';
import type { Analysis } from '../src/core/engine';
import { judge } from '../src/core/judge';
import { recordPuzzle, recordSolved } from '../src/core/record';
import { memoryBackend, Store } from '../src/core/store';

const look = (cp: number, pv: string[], mate: number | null = null): Analysis => ({ cp, mate, best: pv[0]!, lines: [{ cp, mate, pv }] });
/** Answers each call in turn. */
const engine = (...answers: Analysis[]) => ({ analyse: async () => answers.shift()! });

describe('judging a move that is not the puzzle\'s', () => {
  // A quiet position: the answer is taking the queen.
  const open = '3q2k1/5pp1/7p/8/8/8/5PPP/3R2K1 w - - 0 1';

  it('counts a move that wins about as much as no miss', async () => {
    const v = await judge(engine(look(600, ['d8a8']), look(620, ['d8d1'])), open, 'g2g3', ['d1d8']);
    expect(v.also).toBe(true);
    expect(v.text).toBe('g3 also wins, so no miss. The puzzle wants a different move. Try again.');
  });
  it('counts a much weaker winning move as a miss, without naming the answer', async () => {
    const v = await judge(engine(look(200, ['d8a8']), look(900, ['d8d1'])), open, 'g2g3', ['d1d8']);
    expect(v.also).toBe(false);
    expect(v.text).not.toContain('Rxd8');
    expect(v.arrow).toEqual({ from: 'd8', to: 'a8' });
  });
  it('wants the mate to be just as fast', async () => {
    // Doubled rooks mate in two. After a different first move there must be a mate in one left.
    const two = 'r2r2k1/5ppp/8/8/8/8/3R1PPP/3R2K1 w - - 0 1';
    const rest = ['d2d8', 'a8d8', 'd1d8'];
    expect((await judge(engine(look(9990, ['g8f8'], 1)), two, 'h2h3', rest)).also).toBe(true);
    expect((await judge(engine(look(9970, ['g8f8'], 3)), two, 'h2h3', rest)).also).toBe(false);
  });
});

describe('path points', () => {
  const puzzle = { id: 'x1', fen: open(), moves: ['g8h8', 'd1d8'], rating: 900, themes: ['hangingPiece'] };
  function open() { return '3q2k1/5ppp/8/8/8/8/5PPP/3R2K1 b - - 0 1'; }

  it('pays once per puzzle, and a miss ends the run', async () => {
    const store = new Store(memoryBackend());
    await recordSolved(store, 'a', true);
    await recordSolved(store, 'b', true);
    await recordSolved(store, 'b', true);
    expect(store.data.profile).toMatchObject({ pathPoints: 21, pathRun: 2 });
    await recordPuzzle(store, puzzle, { ok: false, ms: 1, mode: 'train' });
    expect(store.data.profile.pathRun).toBe(0);
    await recordSolved(store, 'x1', false);
    expect(store.data.profile.pathPoints).toBe(24);
  });
  it('leaves the run alone for Rush', async () => {
    const store = new Store(memoryBackend());
    await recordSolved(store, 'a', true);
    await recordPuzzle(store, puzzle, { ok: false, ms: 1, mode: 'rush' });
    expect(store.data.profile.pathRun).toBe(1);
  });
});
