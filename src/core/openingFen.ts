import { Chess } from 'chess.js';
import type { Opening } from '#openings';
import { parseAnnotated } from './pgn';

const kept = new Map<string, string>();

/** The position that stands for an opening, from the side you play: as far as all its lines agree, and at least two moves each. */
export function openingFen(o: Opening): string {
  const known = kept.get(o.id);
  if (known) return known;
  const lines = o.lines.map((l) => parseAnnotated(l.pgn).map((m) => m.san));
  const first = lines[0]!;
  let same = 0;
  while (same < first.length && lines.every((l) => l[same] === first[same])) same++;
  const chess = new Chess();
  for (const san of first.slice(0, Math.max(same, 4))) chess.move(san);
  const fen = `${chess.fen().split(' ')[0]} ${o.side === 'white' ? 'w' : 'b'}`;
  kept.set(o.id, fen);
  return fen;
}
