import { describe, expect, it } from 'vitest';
import { does, toldBefore, why } from '../src/core/coach';
import type { Analysis } from '../src/core/engine';
import { outcomeText, readOutcomes } from '../src/core/outcome';
import { START_FEN } from '../src/core/chess';

describe('where a puzzle line ends', () => {
  const given = 'In this line you give up a rook for a knight.';
  it('joins the material to the judgement', () => {
    expect(outcomeText(given, '', 'winning')).toBe('You give up a rook for a knight, but the position you reach is winning.');
    expect(outcomeText(given, 'You are threatening Qg7 mate.', 'better')).toBe('You give up a rook for a knight, but the position you reach is better for you. You are threatening Qg7 mate.');
    expect(outcomeText(given, '', 'holds')).toBe('You give up a rook for a knight, and reach a position that holds.');
    expect(outcomeText(null, '', 'winning')).toBe('The position you reach is winning.');
  });
  it('says no more than before without a judgement', () => {
    expect(outcomeText(given, 'x', undefined)).toBe(given);
    expect(outcomeText(null, '', undefined)).toBeNull();
  });
  it('reads the three lists', () => {
    expect(readOutcomes({ winning: 'a b', better: '', holds: 'c' })).toEqual(new Map([['a', 'winning'], ['b', 'winning'], ['c', 'holds']]));
  });
});

describe('a general reason is said once a game', () => {
  const moves = ['b1c3', 'b8c6', 'g1f3', 'g8f6'];
  it('leaves the second knight to the badge', () => {
    const told = toldBefore(START_FEN, moves, 2);
    expect([...told]).toEqual(['develop']);
    expect(does('r1bqkbnr/pppppppp/2n5/8/8/2N5/PPPPPPPP/R1BQKBNR w KQkq - 2 2', 'g1f3', false, told)).toBe('');
  });
  it('is kept for each side apart and forgotten when the move is taken back', () => {
    expect([...toldBefore(START_FEN, moves, 0)]).toEqual([]);
    expect([...toldBefore(START_FEN, ['e2e3', 'b8c6'], 2)]).toEqual([]);
  });
});

describe('a check with praise', () => {
  const fen = 'r5k1/5ppp/8/8/8/8/5PPP/3Q2K1 w - - 0 1';
  const look = (pv: string[], cp: number): Analysis => ({ cp, mate: null, best: pv[0]!, lines: [{ cp, mate: null, pv }, { cp: -500, mate: null, pv: ['g2g3'] }] });
  it('leaves out a check that leads nowhere', () => {
    expect(why('great', look(['d1b3'], 0), fen, 'd1b3')).not.toContain('gives check.');
  });
});

describe('sentences that read well', () => {
  it('says attacks once', () => {
    expect(does('6kr/8/8/8/4p3/8/4Q3/6K1 w - - 0 1', 'e2e4')).not.toMatch(/attacks.*attacks/);
    expect(does('k6r/8/8/8/4p3/8/8/3Q2K1 w - - 0 1', 'd1d4')).not.toMatch(/attacks.*attacks/);
  });
});
