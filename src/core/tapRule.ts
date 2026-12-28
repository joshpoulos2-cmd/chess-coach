// Which wrong taps cost nothing: the ones that come from not knowing whose piece, or what kind of thing, is asked for.
import { Chess, type Square } from 'chess.js';

/**
 * What to say of a wrong tap that is not held against anyone, or null where it counts as a miss. `sides` marks a
 * question that is itself about which side's piece it is.
 */
export function tapRule(asked: { fen: string; squares: string[]; sides?: boolean }, tapped: string): string | null {
  if (asked.squares.includes(tapped)) return null;
  const chess = new Chess(asked.fen, { skipValidation: true });
  const at = (sq: string) => chess.get(sq as Square);
  const hit = at(tapped);
  if (!hit) return null;
  const right = asked.squares.map(at);
  if (right.every((p) => !p)) return 'Tap the empty square, not the piece.';
  const colour = right[0]?.color;
  if (asked.sides || !right.every((p) => p?.color === colour) || hit.color === colour) return null;
  return `Look at ${colour === 'w' ? "White's" : "Black's"} pieces here.`;
}
