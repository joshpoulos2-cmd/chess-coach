import { describe, expect, it } from 'vitest';
import { CLASS_ORDER, judge, performance, phaseOf, type Judged } from '../src/core/classify';
import { START_FEN } from '../src/core/chess';
import type { MoveClass } from '../src/core/types';
// Positions from real games with Stockfish 19 lite's own analysis at depth 14, two lines.
import fixtures from './classify.fixtures.json';

const cases = fixtures as unknown as { name: string; game: string; san: string; input: Judged }[];
const expected: Record<string, MoveClass> = {
  brilliant: 'brilliant', unsound: 'blunder', great: 'great', miss: 'miss', blunder: 'blunder',
  best: 'best', excellent: 'excellent', good: 'good', inaccuracy: 'inaccuracy', mistake: 'mistake',
};

describe('move grades', () => {
  it.each(cases.map((c) => [c.name, c.san, c]))('%s: %s', (name, _san, c) => {
    expect(judge(c.input).cls).toBe(expected[name]);
  });
  it('covers every grade, with book from the opening list', () => {
    const quiet = cases.find((c) => c.name === 'best')!;
    expect(judge({ ...quiet.input, book: true }).cls).toBe('book');
    expect(new Set([...Object.values(expected), 'book'])).toEqual(new Set(CLASS_ORDER));
  });
  it('gives Brilliant to the sound queen offer and not to the unsound piece', () => {
    const get = (n: string) => cases.find((c) => c.name === n)!;
    expect([get('brilliant').san, get('unsound').san]).toEqual(['Nxe5', 'Bxf7+']);
    expect(judge(get('unsound').input).cls).not.toBe('brilliant');
    // The same sacrifice in an already crushing position is only Best.
    const b = get('brilliant').input;
    const crushing = { ...b.before, lines: b.before.lines.map((l) => ({ ...l, cp: 900 })) };
    expect(judge({ ...b, before: crushing, after: { cp: 900, mate: null } }).cls).toBe('best');
  });
  it('splits a game into phases and estimates strength from accuracy', () => {
    expect(phaseOf(START_FEN)).toBe('opening');
    expect(phaseOf(START_FEN.replace('0 1', '0 20'))).toBe('middlegame');
    expect(phaseOf('4k3/pp3ppp/8/8/8/8/PP3PPP/3RK2R w K - 0 9')).toBe('endgame');
    expect([0, 70, 85, 100].map(performance)).toEqual([100, 1000, 1650, 2700]);
  });
});
