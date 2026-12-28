import { Chess, type PieceSymbol, type Square } from 'chess.js';
import { Chessground } from 'chessground';
import type { Api } from 'chessground/api';
import { getKeyAtDomPos, whitePov } from 'chessground/board';
import { premove as premoveSquares } from 'chessground/premove';
import { read as readFen } from 'chessground/fen';
import type { Key, MouchEvent as Press } from 'chessground/types';
import { eventPosition } from 'chessground/util';
import type { ComponentChildren } from 'preact';
import { useEffect, useLayoutEffect, useRef, useState } from 'preact/hooks';
import { store, useStore } from '../app';
import { castleTarget, dests } from '../core/chess';
import { describeBoard } from '../core/describe';
import { near } from '../core/near';
import { saidMove } from '../core/moveEntry';
import type { Color } from '../core/types';
import { announce } from './announce';
import { MoveEntry } from './MoveEntry';
import { pieceUrl } from './piece';

export interface Arrow { from: string; to?: string; color?: 'green' | 'red' | 'blue' | 'yellow' }

interface Props {
  fen: string;
  orientation: Color;
  /** Side the user may move right now. */
  movable?: Color | 'both' | false;
  /** `premove` is set for a queued move played the moment it became your turn. */
  onMove?: (uci: string, premove?: boolean) => void;
  /** A game against someone: the game settings, such as always queening, apply. */
  game?: boolean;
  lastMove?: [string, string] | null;
  arrows?: Arrow[];
  /** Changed by one to lay the position out again after a move that is not kept: the piece slides back. */
  sync?: number;
  /** Which question this is: another one is laid out afresh, even where a single move would lead to it. */
  scene?: string | number;
  /** Allow queueing a move on the opponent's turn. */
  premove?: boolean;
  /** Drawn over the squares: arrows, rings, badges. */
  children?: ComponentChildren;
}

/** The position last shown on any board, so that a capture can be named, and the last move said. */
let shown = '';
let spoken = '';

/** How long a piece takes to slide to its square. */
const SLIDE = 200;
/** How long the board says whose move it is after the other side's piece is touched. */
const NUDGE = 1600;

const moving = () => !matchMedia('(prefers-reduced-motion: reduce)').matches;

export function Board({ fen, orientation, movable = false, onMove, lastMove, arrows, premove = false, game = false, sync = 0, scene, children }: Props) {
  const el = useRef<HTMLDivElement>(null);
  const api = useRef<Api | null>(null);
  // Puzzles and lessons always ask: the answer may be a knight.
  const autoQueen = useStore().data.profile.settings.autoQueen && game;
  const latest = useRef({ fen, onMove, autoQueen });
  latest.current = { fen, onMove, autoQueen };
  const [promo, setPromo] = useState<{ from: string; to: string; color: 'w' | 'b' } | null>(null);
  const [resync, setResync] = useState(0);
  /** Says whose move it is, once a piece of the other side has been touched. */
  const [nudge, setNudge] = useState(0);
  const turnHere = fen.split(' ')[1] === 'b' ? 'black' : 'white';
  const coords = useStore().data.profile.settings.coords;
  /** A promotion already chosen in the move lists, so the board does not ask again. */
  const chosen = useRef<PieceSymbol | null>(null);
  /** The queued move was dragged: tapped, king then rook only chooses the rook. */
  const dragged = useRef(false);
  /** A position is on the board, so the next one may slide from it. */
  const laid = useRef(false);
  const staged = useRef(scene);

  /** Lets the king be put on the rook, where it may castle that way. */
  const allowRook = (from: Key, to: Key) => {
    const list = api.current?.state.movable.dests?.get(from);
    const target = castleTarget(latest.current.fen, from, to);
    if (list && target && list.includes(target as Key)) api.current!.state.movable.dests!.set(from, [...list, to]);
  };

  useLayoutEffect(() => {
    laid.current = false;
    api.current = Chessground(el.current!, {
      coordinates: store.data.profile.settings.coords,
      addPieceZIndex: false,
      trustAllEvents: import.meta.env.DEV, // scripted UI tests
      blockTouchScroll: true,
      animation: { enabled: false, duration: SLIDE },
      movable: {
        free: false,
        events: {
          after: (from, dropped, meta) => {
            // Put on its rook, the king is reported on the square it castles to, like any other move.
            const to = castleTarget(latest.current.fen, from, dropped) ?? dropped;
            const chess = new Chess(latest.current.fen, { skipValidation: true });
            const piece = chess.get(from as Square);
            const promotes = piece?.type === 'p' && (to[1] === '8' || to[1] === '1');
            const picked = chosen.current;
            chosen.current = null;
            // A premoved pawn queens: there is no time to ask.
            const premoved = !!(meta as { premove?: boolean } | undefined)?.premove;
            if (premoved) latest.current.onMove?.(from + to + (promotes ? 'q' : ''), true);
            else if (promotes && picked) latest.current.onMove?.(from + to + picked);
            else if (promotes && latest.current.autoQueen) latest.current.onMove?.(from + to + 'q');
            else if (promotes) setPromo({ from, to, color: piece!.color });
            else latest.current.onMove?.(from + to);
          },
        },
      },
      premovable: { enabled: false, events: { set: () => { dragged.current = !!api.current?.state.stats.dragged; } } },
      draggable: { showGhost: true },
      drawable: { enabled: false, visible: true },
    });
    // Chessground has no touchcancel: a call or the home swipe mid-drag would leave the piece in the air.
    const cancelled = () => { if (api.current?.state.draggable.current) api.current.cancelMove(); };
    document.addEventListener('touchcancel', cancelled);
    // The rook is no destination until the king is let go on it, so that there is no dot there and a tap on the
    // rook still picks the rook. This runs before Chessground sees the drop.
    const dropped = (e: Event) => {
      const s = api.current?.state, held = s?.draggable.current;
      if (!s || !held?.started || (e.type === 'touchend' && e.target !== held.originTarget)) return;
      const to = getKeyAtDomPos(eventPosition(e as unknown as Press) ?? held.pos, whitePov(s), s.dom.bounds());
      if (to) allowRook(held.orig, to);
    };
    document.addEventListener('mouseup', dropped, true);
    document.addEventListener('touchend', dropped, true);
    return () => {
      document.removeEventListener('touchcancel', cancelled);
      document.removeEventListener('mouseup', dropped, true);
      document.removeEventListener('touchend', dropped, true);
      api.current?.destroy();
    };
  }, [coords]);

  useLayoutEffect(() => {
    const chess = new Chess(fen, { skipValidation: true });
    const turn = chess.turn() === 'w' ? 'white' : 'black';
    // A move slides. Another position altogether is simply there, instead of every piece flying across.
    const state = api.current?.state;
    if (state) {
      const other = staged.current !== scene;
      staged.current = scene;
      if (other) api.current!.selectSquare(null);
      const slides = laid.current && (other ? api.current!.getFen() === fen.split(' ')[0] : near(state.pieces, readFen(fen)));
      state.animation.enabled = slides && moving();
      if (!slides) {
        const wrap = el.current!;
        wrap.classList.remove('arrive');
        void wrap.offsetWidth; // starts the fade again
        wrap.classList.add('arrive');
        setTimeout(() => wrap.classList.remove('arrive'), SLIDE);
      }
      laid.current = true;
    }
    api.current?.set({
      premovable: { enabled: premove },
      fen,
      orientation,
      turnColor: turn,
      check: chess.inCheck() ? turn : false,
      lastMove: (lastMove ?? undefined) as Key[] | undefined,
      movable: { color: movable || undefined, dests: movable === turn || movable === 'both' ? (dests(chess) as Map<Key, Key[]>) : new Map() },
    });
    // Your own next move slides whatever came before.
    if (state) state.animation.enabled = moving();
    // A queued move plays the moment it is your turn; an illegal one is dropped.
    if (!premove || !movable) api.current?.cancelPremove();
    else if (movable === turn) {
      const queued = api.current?.state.premovable.current;
      if (queued && dragged.current) allowRook(queued[0], queued[1]);
      api.current?.playPremove();
    }
  }, [fen, orientation, movable, premove, lastMove?.join(), resync, sync, scene, coords]);

  useLayoutEffect(() => {
    api.current?.setAutoShapes((arrows ?? []).map((a) => ({
      orig: a.from as Key, dest: a.to as Key | undefined, brush: a.color ?? 'green',
    })));
  }, [JSON.stringify(arrows), orientation, coords]);

  useEffect(() => { setPromo(null); chosen.current = null; }, [fen, scene]);

  useEffect(() => {
    if (!nudge) return;
    const t = setTimeout(() => setNudge(0), NUDGE);
    return () => clearTimeout(t);
  }, [nudge]);
  useEffect(() => setNudge(0), [fen, scene]);
  /** In a lesson or a puzzle, a touch on the wrong side's piece is a question, and this answers it. */
  const touched = (e: PointerEvent) => {
    const s = api.current?.state;
    if (!s || game || !movable || movable === 'both' || movable !== turnHere) return;
    const at = getKeyAtDomPos([e.clientX, e.clientY], whitePov(s), s.dom.bounds());
    const piece = at && s.pieces.get(at);
    if (!piece || piece.color === movable || s.selected) return;
    setNudge((n) => n + 1);
    announce(`${movable === 'white' ? 'White' : 'Black'} to move.`);
  };

  // Say each move that reaches the board, with check and mate, and whose move it is if the screen does not.
  useEffect(() => {
    const before = shown;
    shown = fen;
    const key = `${fen} ${lastMove?.join()}`;
    if (key === spoken) return;
    spoken = key;
    if (!lastMove) {
      // A position set up with you in check has no move to report.
      const chess = new Chess(fen, { skipValidation: true });
      if (movable && chess.inCheck()) announce(`${chess.turn() === 'w' ? 'White' : 'Black'} is in check.`);
      return;
    }
    const words = saidMove(fen, lastMove, before);
    if (!words) return;
    const turn = fen.split(' ')[1] === 'b' ? 'Black' : 'White';
    announce((screen, last) => {
      let out = words;
      if (/in check|checkmate/.test(screen)) out = out.replace(/ (Check|Checkmate)\.$/, '');
      const mine = movable === 'both' || movable === turn.toLowerCase();
      if (last && mine && !/your move|to move/.test(screen) && !/mate\.$/.test(words)) out += movable === 'both' ? ` ${turn} to move.` : ' Your move.';
      return out;
    });
  }, [fen, lastMove?.join()]);

  const side = movable === 'both' ? turnHere : movable && (movable === turnHere || premove) ? movable : null;
  /** The same two presses a finger makes, so premoves and promotion follow the same rules. */
  const play = (from: string, to: string, promotion?: PieceSymbol) => {
    chosen.current = promotion ?? null;
    api.current?.selectSquare(null);
    api.current?.selectSquare(from as Key);
    api.current?.selectSquare(to as Key);
  };

  return (
    <div class="board" onPointerDownCapture={touched}>
      <div class="cg-wrap" ref={el} aria-hidden="true" />
      <p class="sr-only">{describeBoard(fen, lastMove, arrows)}</p>
      {onMove && <MoveEntry fen={fen} color={side && (side === 'white' ? 'w' : 'b')} onPlay={play}
        reach={(from) => (api.current ? premoveSquares(api.current.state.pieces, from as Key, api.current.state.premovable.castle) : [])} />}
      {children}
      {nudge > 0 && movable && movable !== 'both' && <Turn key={nudge} color={movable} />}
      {promo && <Promotion {...promo} orientation={orientation}
        onCancel={() => { setPromo(null); setResync((n) => n + 1); }}
        onPick={(p) => { setPromo(null); onMove?.(promo.from + promo.to + p); }} />}
    </div>
  );
}

/** Over the board for a moment: the king of the side to move and whose move it is. */
const Turn = ({ color }: { color: Color }) => (
  <p class="turn-nudge" aria-hidden="true">
    <img src={pieceUrl(color === 'white' ? 'wK' : 'bK')} alt="" />{color === 'white' ? 'White' : 'Black'} to move
  </p>
);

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
