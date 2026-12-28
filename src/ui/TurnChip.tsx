import type { Color } from '../core/types';
import { pieceUrl } from './piece';

export const turnIn = (fen: string): Color => (fen.split(' ')[1] === 'b' ? 'black' : 'white');

/** The king of a side on a square that sets it off: pale behind the black king, mid behind the white. */
export const KingPic = ({ color }: { color: Color }) => (
  <i class={`king-pic ${color}`} aria-hidden="true"><img src={pieceUrl(color === 'white' ? 'wK' : 'bK')} alt="" /></i>
);

/** Whose move it is: the one wording and picture for every board that asks for a move. */
export function TurnChip({ color }: { color: Color }) {
  return (
    <span class="turn-chip">
      <KingPic color={color} />{color === 'white' ? 'White' : 'Black'} to move
    </span>
  );
}
