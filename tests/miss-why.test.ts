import { describe, expect, it } from 'vitest';
import { missWhy } from '../src/core/missWhy';

describe('why a lesson move was wrong', () => {
  it('names a piece left to be taken', () => {
    expect(missWhy('4k3/8/8/8/8/8/1r6/R3K3 w - - 0 1', 'a1a2')).toBe('Your rook on a2 can be taken and you lose material.');
  });
  it('names a piece the reply wins', () => {
    expect(missWhy('4k3/8/8/8/1b6/8/3N4/7K w - - 0 1', 'h1g1', 'b4d2')).toBe('It leaves your knight on d2 to be taken.');
  });
  it('names stalemate and mate', () => {
    expect(missWhy('7k/8/8/6Q1/8/8/8/4K3 w - - 0 1', 'g5g6')).toContain('stalemate');
    expect(missWhy('3r2k1/5ppp/8/8/8/8/5PPP/R5K1 w - - 0 1', 'a1a7', 'd8d1')).toBe('It allows Rd1#, which is checkmate.');
  });
  it('says nothing it cannot show', () => {
    expect(missWhy('4k3/8/8/8/8/8/8/4K2R w - - 0 1', 'h1h2', 'e8d7')).toBe('');
    expect(missWhy('4k3/8/8/8/8/8/8/4K2R w - - 0 1', 'h1h9')).toBe('');
  });
  it('says what the answer does: a pin, a fork, a mate threat', () => {
    expect(missWhy('7r/pp6/8/2p1k3/5N2/2PP2K1/PP6/8 w - - 0 1', 'g3f3', 'h8f8')).toBe('It allows Rf8, which pins your knight on f4 to your king on f3.');
    expect(missWhy('4k3/8/8/3n4/8/8/7P/R5K1 w - - 0 1', 'h2h3', 'd5c3')).toBe('');
    expect(missWhy('6k1/5ppp/8/8/4n3/8/5PPP/R5K1 w - - 0 1', 'a1d1', 'e4c3')).not.toContain('fork');
    expect(missWhy('6k1/5ppp/8/8/3n4/8/5PPP/2R4K w - - 0 1', 'c1g1', 'd4e2')).not.toContain('fork');
    expect(missWhy('6k1/5ppp/8/8/3n4/8/Q4PPP/2R4K w - - 0 1', 'h2h3', 'd4e2')).toBe('');
    expect(missWhy('6k1/5ppp/8/8/3n4/8/P4PPP/R1R4K w - - 0 1', 'h2h3', 'd4b3')).toBe('');
    expect(missWhy('6k1/5ppp/8/8/3n4/8/5PPP/R1R4K w - - 0 1', 'h2h3', 'd4b3')).toBe('It allows Nb3, which forks your rook on a1 and your rook on c1.');
    expect(missWhy('r7/5pkp/6p1/4p3/BQ1pP3/P1q3PP/5R1K/8 b - - 0 1', 'h7h5', 'b4e7')).toBe('');
  });
});
