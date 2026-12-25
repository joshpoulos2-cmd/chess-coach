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
});
