import { describe, expect, it } from 'vitest';
import { castleTarget } from '../src/core/chess';

const BOTH = 'r3k2r/8/8/8/8/8/8/R3K2R w KQkq - 0 1';

describe('castling by putting the king on the rook', () => {
  it('goes the way of the rook, for both colours', () => {
    expect([castleTarget(BOTH, 'e1', 'h1'), castleTarget(BOTH, 'e1', 'a1')]).toEqual(['g1', 'c1']);
    const black = BOTH.replace(' w ', ' b ');
    expect([castleTarget(black, 'e8', 'h8'), castleTarget(black, 'e8', 'a8')]).toEqual(['g8', 'c8']);
  });
  it('is only for a king and its own rook, on its turn', () => {
    expect(castleTarget(BOTH, 'e1', 'g1')).toBeNull();
    expect(castleTarget(BOTH, 'a1', 'h1')).toBeNull();
    expect(castleTarget(BOTH, 'e1', 'h8')).toBeNull();
    expect(castleTarget(BOTH, 'e8', 'h8')).toBeNull();
  });
  it('is refused where the way is blocked or attacked, or the right has gone', () => {
    expect(castleTarget('4k3/8/8/8/8/8/8/RN2K1NR w KQ - 0 1', 'e1', 'h1')).toBeNull();
    expect(castleTarget('4k3/8/8/8/8/8/8/RN2K1NR w KQ - 0 1', 'e1', 'a1')).toBeNull();
    expect(castleTarget('4kr2/8/8/8/8/8/8/R3K2R w KQ - 0 1', 'e1', 'h1')).toBeNull();
    expect(castleTarget('4kr2/8/8/8/8/8/8/R3K2R w KQ - 0 1', 'e1', 'a1')).toBe('c1');
    expect(castleTarget('r3k2r/8/8/8/8/8/8/R3K2R w Qkq - 0 1', 'e1', 'h1')).toBeNull();
  });
  it('leaves a king beside a rook alone', () => {
    expect(castleTarget('4k3/8/8/8/8/8/8/6KR w - - 0 1', 'g1', 'h1')).toBeNull();
  });
});
