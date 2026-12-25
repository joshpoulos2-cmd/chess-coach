import { Chess, type PieceSymbol, type Square } from 'chess.js';
import { Chessground } from 'chessground';
import type { Api } from 'chessground/api';
import type { Key } from 'chessground/types';
import type { ComponentChildren } from 'preact';
import { useEffect, useLayoutEffect, useRef, useState } from 'preact/hooks';
import { store, useStore } from '../app';
import { dests } from '../core/chess';
import { describeBoard } from '../core/describe';
import type { Color } from '../core/types';
import { pieceUrl } from './piece';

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
      animation: { enabled: !matchMedia('(prefers-reduced-motion: reduce)').matches, duration: 150 },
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
    // Chessground has no touchcancel: a call or the home swipe mid-drag would leave the piece in the air.
    const cancelled = () => { if (api.current?.state.draggable.current) api.current.cancelMove(); };
    document.addEventListener('touchcancel', cancelled);
    return () => { document.removeEventListener('touchcancel', cancelled); api.current?.destroy(); };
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
      <div class="cg-wrap" ref={el} aria-hidden="true" />
      <p class="sr-only">{describeBoard(fen, lastMove, arrows)}</p>
      {children}
      {promo && <Promotion {...promo} orientation={orientation}
        onCancel={() => { setPromo(null); setResync((n) => n + 1); }}
        onPick={(p) => { setPromo(null); onMove?.(promo.from + promo.to + p); }} />}
    </div>
  );
}

const PROMOTIONS: [PieceSymbol, string][] = [['q', 'Queen'], ['n', 'Knight'], ['r', 'Rook'], ['b', 'Bishop']];

/** A column of pieces on the promotion file, the queen on the square itself. */
function Promotion({ to, color, orientation, onPick, onCancel }: {
  to: string; color: 'w' | 'b'; orientation: Color; onPick: (p: PieceSymbol) => void; onCancel: () => void;
}) {
  const file = to.charCodeAt(0) - 97;
  const atTop = (to[1] === '8') === (orientation === 'white');
  return (
    <div class="promo" onClick={onCancel}>
      <div class={`promo-col${atTop ? '' : ' up'}`} role="dialog" aria-label="Choose a piece"
        style={{ left: `${(orientation === 'white' ? file : 7 - file) * 12.5}%` }}>
        {PROMOTIONS.map(([p, name]) => (
          <button type="button" key={p} aria-label={name} onClick={(e) => { e.stopPropagation(); onPick(p); }}>
            <img src={pieceUrl(color + p.toUpperCase())} alt="" />
          </button>
        ))}
      </div>
    </div>
  );
}
