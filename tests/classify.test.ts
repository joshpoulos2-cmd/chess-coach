import { describe, expect, it } from 'vitest';
import { CLASS_ORDER, judge, phaseOf, type Judged } from '../src/core/classify';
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
  it('does not call a check evasion or the rescue of an attacked queen Great', () => {
    const only = (fen: string, uci: string, sign: 1 | -1) => {
      const at = (cp: number, move: string) => ({ cp: cp * sign, mate: null, pv: [move] });
      return judge({ fen, uci, before: { cp: 100 * sign, mate: null, best: uci, lines: [at(100, uci), at(-300, 'a1a1')] }, after: { cp: 100 * sign, mate: null } }).cls;
    };
    expect(only('5k2/p1p4R/1p6/3p1pP1/P2P1P2/2r3K1/8/8 w - - 0 36', 'g3h4', 1)).toBe('best');
    expect(only('rnb1kb1r/p2p1ppp/5n2/1p3Nq1/4PpPP/3P4/PPP5/RNBQ1KR1 b kq - 0 12', 'g5g6', -1)).toBe('best');
  });
  it('never plays down walking into a forced mate', () => {
    // 10.exd4 allows Bb4 mate. White is worse already, so the winning chances alone hardly move.
    const fen = 'r3kbnr/1ppq1pp1/p1n1b2p/4p3/P2p4/2KBPP2/1PPP2PP/RNBQ2NR w kq - 0 10';
    const at = (cp: number) => judge({
      fen, uci: 'e3d4', after: { cp: -10_000, mate: -1 },
      before: { best: 'c3b3', cp, mate: null, depth: 14, lines: [{ cp, mate: null, pv: ['c3b3'] }] } as unknown as Judged['before'],
    }).cls;
    expect([at(-300), at(-650), at(-850), at(-1500)]).toEqual(['blunder', 'blunder', 'mistake', 'inaccuracy']);
  });
  it('splits a game into phases', () => {
    expect(phaseOf(START_FEN)).toBe('opening');
    expect(phaseOf(START_FEN.replace('0 1', '0 20'))).toBe('middlegame');
    expect(phaseOf('4k3/pp3ppp/8/8/8/8/PP3PPP/3RK2R w K - 0 9')).toBe('endgame');
  });
});
