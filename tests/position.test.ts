import { describe, expect, it } from 'vitest';
import { START_FEN } from '../src/core/chess';
import { addMove, checkPosition, fresh, lineOf, pgnOf, readPosition } from '../src/core/position';

describe('analysis board positions', () => {
  it('keeps the main line when you try another move', () => {
    let t = fresh(START_FEN, ['e2e4', 'e7e5', 'g1f3'], 1);
    t = addMove(t, 'e7e5');
    expect([t.cursor, t.side]).toEqual([2, null]);
    t = addMove(t, 'f1c4');
    t = addMove(t, 'b8c6');
    expect(lineOf(t)).toEqual(['e2e4', 'e7e5', 'f1c4', 'b8c6']);
    expect(t.main).toEqual(['e2e4', 'e7e5', 'g1f3']);
  });
  it('reads FEN and PGN and writes PGN back', () => {
    expect(readPosition('4k3/8/8/8/8/8/4P3/4K3').start).toBe('4k3/8/8/8/8/8/4P3/4K3 w - - 0 1');
    const r = readPosition('[Event "x"]\n\n1. e4 e5 2. Nf3 *');
    expect(r).toEqual({ start: START_FEN, moves: ['e2e4', 'e7e5', 'g1f3'] });
    expect(pgnOf(r.start, r.moves)).toContain('1. e4 e5 2. Nf3');
    expect(() => readPosition('hello')).toThrow();
  });
  it('rejects impossible positions', () => {
    expect(checkPosition('8/8/8/8/8/8/4P3/4K3 w - - 0 1')).toMatch(/Not a legal position/);
    expect(checkPosition('4k3/8/8/8/8/8/8/4R2K w - - 0 1')).toBe('The side not to move is in check.');
    expect(checkPosition(START_FEN)).toBeNull();
  });
});
