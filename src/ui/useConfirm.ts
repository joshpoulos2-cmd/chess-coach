// "Confirm each move": your move is shown on the board and only sent once you say so. The clock runs on.
import { Chess } from 'chess.js';
import { useEffect, useState } from 'preact/hooks';
import { useStore } from '../app';
import { tryMove } from '../core/chess';
import { announce } from './announce';

/**
 * `open` is whether you may move in `fen` right now. While a move is held, `preview` is the position
 * with it made. A premove was decided in advance, so it is sent at once.
 */
export function useConfirm(fen: string, open: boolean, send: (uci: string) => void) {
  const on = !!useStore().data.profile.settings.confirmMove;
  const [held, setHeld] = useState<{ fen: string; uci: string } | null>(null);
  // Anything that changes the position or ends your turn drops a move not yet confirmed.
  useEffect(() => { setHeld(null); }, [fen, open]);
  const uci = open && held?.fen === fen ? held.uci : null;
  let preview: string | null = null;
  if (uci) {
    const chess = new Chess(fen);
    preview = tryMove(chess, uci) ? chess.fen() : null;
  }
  return {
    uci: preview ? uci : null,
    preview,
    onMove(move: string, premove?: boolean) {
      if (!on || premove) return send(move);
      setHeld({ fen, uci: move });
      announce('Confirm or undo your move.');
    },
    confirm() {
      if (!uci) return;
      setHeld(null);
      send(uci);
    },
    undo: () => setHeld(null),
  };
}
