import { describe, expect, it } from 'vitest';
import { reading, type Voice } from '../src/core/banter';
import { hints } from '../src/core/coach';
import { afterReply } from '../src/core/explain';
import { whyLine } from '../src/core/why';

describe('material given up', () => {
  const line = (fen: string, moves: string) => whyLine(fen, moves.split(' ')).result;
  it('does not count what the set-up move took', () => {
    expect(line('8/7k/6pp/8/3p4/3QpPqP/4K1P1/8 w - - 3 40', 'd3d4 g3f2 e2d3 f2d2 d3c4 d2d4 c4d4 e3e2') ?? '').not.toContain('give up');
  });
  it('counts what goes in your own moves', () => {
    // Their pawn advances, you take it with the queen and lose the queen.
    expect(line('6k1/3p4/2p5/8/8/8/8/3Q2K1 b - - 0 1', 'd7d5 d1d5 c6d5')).toBe('In this line you give up a queen for a pawn.');
  });
});

describe('what is said after their answer', () => {
  const text = 'Nf3 loses material. Your knight on f3 can be taken with gxf3. Nc6 was better.';
  // White to move again: the capture named is Black's.
  it('drops a capture that can no longer happen', () => {
    expect(afterReply(text, '4k3/8/8/8/6p1/8/8/4K3 w - - 0 1')).toBe('Nf3 loses material. Nc6 was better.');
  });
  it('keeps one that still can', () => {
    expect(afterReply(text, '4k3/8/8/8/6p1/5N2/8/4K3 w - - 0 1')).toBe(text);
  });
  it('drops what leaned on it', () => {
    expect(afterReply('dxe6 allows Bxe6, which takes your pawn. You can take back, but you are no longer winning. A better move was d5.', '4k3/8/8/8/8/8/8/4K3 w - - 0 1'))
      .toBe('A better move was d5.');
  });
});

describe('the first hint', () => {
  it('points at an unguarded piece before your own attacked one', () => {
    // Your rook on a1 is attacked by the bishop; their knight on h5 stands alone.
    expect(hints('r3k3/p7/5b2/7n/8/8/P4PPP/R2QK3 w - - 0 1', ['d1h5'])[0]!.text).toBe('One of their pieces can be taken for nothing.');
  });
});

describe('the idle remark', () => {
  const voice = { rants: [{ id: 'a', kind: 'true', say: 's', more: 'm' }] } as unknown as Voice;
  const said = [{ ply: 6, key: 'r.a', say: 's' }];
  it('waits while a fact from this ply is up', () => {
    expect(reading(voice, said, 6)).toBe(true);
    expect(reading(voice, said, 8)).toBe(false);
    expect(reading(voice, [...said, { ply: 6, key: 'undo.0', say: 'x' }], 6)).toBe(false);
  });
});

describe('a puzzle result with a verdict', () => {
  it('does not weigh what they can take back against a won position', async () => {
    const { outcomeText } = await import('../src/core/outcome');
    const r = 'You have taken a rook for a pawn so far, though White can still win back more than that.';
    expect(outcomeText(r, '', 'winning')).toBe('You have taken a rook for a pawn so far, and the position you reach is winning.');
    expect(outcomeText(r, '', undefined)).toBe(r);
  });
});
