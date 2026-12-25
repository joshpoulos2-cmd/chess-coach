import { describe, expect, it } from 'vitest';
import { PuzzleRun } from '../src/core/puzzle';

const make = (fen: string, moves: string) => new PuzzleRun({ id: 't', fen, moves: moves.split(' '), rating: 800, themes: [] });
// Black plays ...h6 first, then White has a back-rank mate.
const backRank = () => make('6k1/2p2ppp/8/8/8/8/5PPP/RR4K1 b - - 0 1', 'c7c5 a1a8');

describe('puzzle run', () => {
  it('plays the opponent move first, then accepts the solution', () => {
    const run = make('r3k3/8/8/3N4/8/8/PP6/4K3 b q - 0 1', 'a8b8 d5c7 e8d7 c7a6');
    expect(run.color).toBe('white');
    expect(run.attempt('d5c7')).toBe('wrong');
    expect(run.advance()?.from).toBe('a8');
    expect(run.attempt('d5c7')).toBe('correct');
    expect(run.waiting).toBe(true);
    expect(run.advance()?.to).toBe('d7');
    expect(run.attempt('c7a6')).toBe('solved');
    expect(run.score).toBe(1);
  });
  it('fails on a wrong move and stays failed', () => {
    const run = make('r3k3/8/8/3N4/8/8/PP6/4K3 b q - 0 1', 'a8b8 d5c7');
    run.advance();
    expect(run.attempt('a2a3')).toBe('wrong');
    expect(run.attempt('d5c7')).toBe('solved');
    expect(run.score).toBe(0);
  });
  it('counts a hint as a fail for rating', () => {
    const run = backRank();
    run.advance();
    expect(run.hint()).toBe('a1');
    expect(run.attempt('a1a8')).toBe('solved');
    expect(run.score).toBe(0);
  });
  it('accepts any move that gives mate', () => {
    const run = backRank();
    run.advance();
    expect(run.attempt('b1b8')).toBe('solved');
    expect(run.score).toBe(1);
  });
  it('requires the right promotion piece', () => {
    const run = make('8/P6k/8/8/8/8/7K/8 b - - 0 1', 'h7g7 a7a8q');
    run.advance();
    expect(run.attempt('a7a8n')).toBe('wrong');
    expect(run.attempt('a7a8q')).toBe('solved');
  });
});
