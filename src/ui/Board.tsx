import { Chess, type PieceSymbol, type Square } from 'chess.js';
import { Chessground } from 'chessground';
import type { Api } from 'chessground/api';
import type { Key } from 'chessground/types';
import type { ComponentChildren } from 'preact';
import { useEffect, useLayoutEffect, useRef, useState } from 'preact/hooks';
import { store, useStore } from '../app';
import { dests } from '../core/chess';
import type { Color } from '../core/types';

export interface Arrow { from: string; to?: string; color?: 'green' | 'red' | 'blue' | 'yellow' }

interface Props {
  fen: string;
  orientation: Color;
  /** Side the user may move right now. */
  movable?: Color | 'both' | false;
  onMove?: (uci: string) => void;
  lastMove?: [string, string] | null;
  arrows?: Arrow[];
  /** Allow queueing a move on the opponent's turn. */
  premove?: boolean;
  /** Drawn over the squares: arrows, rings, badges. */
  children?: ComponentChildren;
}

export function Board({ fen, orientation, movable = false, onMove, lastMove, arrows, premove = false, children }: Props) {
  const el = useRef<HTMLDivElement>(null);
  const api = useRef<Api | null>(null);
  const latest = useRef({ fen, onMove });
  latest.current = { fen, onMove };
  const [promo, setPromo] = useState<{ from: string; to: string; color: 'w' | 'b' } | null>(null);
  const [resync, setResync] = useState(0);
  const coords = useStore().data.profile.settings.coords;

  useLayoutEffect(() => {
    api.current = Chessground(el.current!, {
      coordinates: store.data.profile.settings.coords,
      addPieceZIndex: false,
      trustAllEvents: import.meta.env.DEV, // scripted UI tests
      blockTouchScroll: true,
      animation: { enabled: !matchMedia('(prefers-reduced-motion: reduce)').matches, duration: 180 },
      movable: {
        free: false,
        events: {
          after: (from, to, meta) => {
            const chess = new Chess(latest.current.fen, { skipValidation: true });
            const piece = chess.get(from as Square);
            const promotes = piece?.type === 'p' && (to[1] === '8' || to[1] === '1');
            // A premoved pawn queens: there is no time to ask.
            if (promotes && (meta as { premove?: boolean } | undefined)?.premove) latest.current.onMove?.(from + to + 'q');
            else if (promotes) setPromo({ from, to, color: piece!.color });
            else latest.current.onMove?.(from + to);
          },
        },
      },
      premovable: { enabled: false },
      draggable: { showGhost: true },
      drawable: { enabled: false, visible: true },
    });
    return () => api.current?.destroy();
  }, [coords]);

  useLayoutEffect(() => {
    const chess = new Chess(fen, { skipValidation: true });
    const turn = chess.turn() === 'w' ? 'white' : 'black';
    api.current?.set({
      premovable: { enabled: premove },
      fen,
      orientation,
      turnColor: turn,
      check: chess.inCheck() ? turn : false,
      lastMove: (lastMove ?? undefined) as Key[] | undefined,
      movable: { color: movable || undefined, dests: movable === turn || movable === 'both' ? (dests(chess) as Map<Key, Key[]>) : new Map() },
    });
    // A queued move plays the moment it is your turn; an illegal one is dropped.
    if (!premove || !movable) api.current?.cancelPremove();
    else if (movable === turn) api.current?.playPremove();
  }, [fen, orientation, movable, premove, lastMove?.join(), resync, coords]);

  useLayoutEffect(() => {
    api.current?.setAutoShapes((arrows ?? []).map((a) => ({
      orig: a.from as Key, dest: a.to as Key | undefined, brush: a.color ?? 'green',
    })));
  }, [JSON.stringify(arrows), orientation, coords]);

  useEffect(() => setPromo(null), [fen]);

  return (
    <div class="board">
      <div class="cg-wrap" ref={el} />
      {children}
      {promo && (
        <div class="promo" onClick={() => { setPromo(null); setResync((n) => n + 1); }}>
          <div class="promo-box" role="dialog" aria-label="Choose a piece">
            {(['q', 'r', 'b', 'n'] as PieceSymbol[]).map((p) => (
              <button type="button" key={p} aria-label={{ q: 'Queen', r: 'Rook', b: 'Bishop', n: 'Knight' }[p as 'q']}
                onClick={(e) => { e.stopPropagation(); setPromo(null); onMove?.(promo.from + promo.to + p); }}>
                <img src={`${import.meta.env.BASE_URL}pieces/staunty/${promo.color}${p.toUpperCase()}.svg`} alt="" />
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
