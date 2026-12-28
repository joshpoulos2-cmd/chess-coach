import { Chess } from 'chess.js';
import { expect, it } from 'vitest';
import openings from '#openings';
import { openingFen } from '../src/core/openingFen';

it('gives every opening its own picture, seen from the side you play', () => {
  const start = new Chess().fen().split(' ')[0];
  for (const o of openings) {
    const [rows, turn] = openingFen(o).split(' ');
    expect(rows, o.id).not.toBe(start);
    expect(turn, o.id).toBe(o.side === 'white' ? 'w' : 'b');
  }
});
