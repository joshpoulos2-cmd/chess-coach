/**
 * The one game layout: header, what they say, their bar, board, your bar, move nav, bottom bar.
 * Without `talk` the message area is under your bar instead.
 * Every row but the message area and the free room has a fixed height, so the board never moves or resizes.
 */
import type { PieceSymbol } from 'chess.js';
import type { ComponentChildren } from 'preact';
import { useEffect, useLayoutEffect, useRef, useState } from 'preact/hooks';
import { formatClock } from '../core/clock';
import { loadEco, openingName } from '../core/eco';
import type { Color } from '../core/types';
import { Avatar } from './Avatar';
import { Button } from './common';
import { Icon, type IconName } from './icons';
import { pieceUrl } from './piece';
import '../styles/game.css';

export function GameFrame({ title, sub, onBack, right, nav, top, board, bottom, message, bar, over, compact, talk, past, present }: {
  title: string; sub?: string; onBack: () => void; right?: ComponentChildren; nav: ComponentChildren;
  top?: ComponentChildren; board: ComponentChildren; bottom?: ComponentChildren; message: ComponentChildren;
  bar: ComponentChildren; over?: ComponentChildren;
  /** No player bars: the review. */
  compact?: boolean;
  /** Someone is talking to you: their words go above the board, by their face. */
  talk?: boolean;
  /** An earlier position is on the board: what was last said stays, dimmed. */
  past?: boolean;
  /** Set while looking back: a touch on the board goes to the present position. */
  present?: () => void;
}) {
  const msg = useRef<HTMLElement>(null);
  // Long sentences on a short screen step down a size rather than hide behind a scroll.
  useLayoutEffect(() => {
    const el = msg.current!;
    el.classList.remove('tight');
    if (el.scrollHeight > el.clientHeight + 1) el.classList.add('tight');
  });
  const says = <section key="msg" class={`gf-msg${past ? ' past' : ''}`} ref={msg} aria-live="polite">{message}</section>;
  // The free room is shared above and below, so the board sits a little above the middle.
  const room = <div key="room" class="gf-room" />;
  return (
    <main class={`gf${compact ? ' gf-compact' : ''}${talk ? ' gf-talk' : ''}`}>
      <header class="gf-head">
        <Button variant="ghost" icon="back" label="Back" onClick={onBack} />
        <div class="gf-title"><h1>{title}</h1>{sub && <p>{sub}</p>}</div>
        <div class="gf-right">{right}</div>
      </header>
      {talk && says}
      {!talk && room}
      {top}
      {/* The finger's lifting, not a click: chessground keeps the click from happening. */}
      <div class="gf-board" onPointerUp={present}>{board}<DragRing /></div>
      {bottom}
      {!talk && says}
      {talk && !compact && room}
      {nav}
      {/* In the review the moves stay directly under the board. */}
      {compact && room}
      <footer class="gf-bar">{bar}</footer>
      {over}
    </main>
  );
}

/** The opening these positions are in, once one is known. */
export function useOpening(fens: string[]) {
  const [name, set] = useState('');
  useEffect(() => {
    let live = true;
    void loadEco().then((eco) => { if (live) set(openingName(eco, fens) ?? ''); });
    return () => { live = false; };
  }, [fens[0], fens[fens.length - 1]]);
  return name;
}

/** A large ring on the square under a dragged piece, since the finger hides it. */
function DragRing() {
  const ring = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const host = ring.current!.parentElement!;
    const move = (e: MouseEvent | TouchEvent) => {
      const board = host.querySelector('cg-board');
      const p = 'touches' in e ? e.touches[0] : e;
      const el = ring.current!;
      // Chessground marks the piece on the next frame, so the ring may follow one event behind.
      if (!board || !p || !board.querySelector('piece.dragging')) { el.hidden = true; return; }
      const r = board.getBoundingClientRect(), h = host.getBoundingClientRect();
      const size = r.width / 8;
      const f = Math.floor((p.clientX - r.left) / size), k = Math.floor((p.clientY - r.top) / size);
      el.hidden = f < 0 || f > 7 || k < 0 || k > 7;
      el.style.width = el.style.height = `${size * 2}px`;
      el.style.transform = `translate(${r.left - h.left + (f - 0.5) * size}px, ${r.top - h.top + (k - 0.5) * size}px)`;
    };
    const stop = () => { ring.current!.hidden = true; };
    const moves = ['touchmove', 'mousemove'] as const, ends = ['touchend', 'touchcancel', 'mouseup'] as const;
    for (const t of moves) document.addEventListener(t, move, { passive: true });
    for (const t of ends) document.addEventListener(t, stop);
    return () => {
      for (const t of moves) document.removeEventListener(t, move);
      for (const t of ends) document.removeEventListener(t, stop);
    };
  }, []);
  return <div class="drag-ring" ref={ring} hidden aria-hidden="true" />;
}

/** You get a plain figure; everyone else their own portrait. */
export function Portrait({ id, lost }: { id: string; lost?: boolean }) {
  if (id !== 'you') return <Avatar id={id} lost={lost} />;
  return (
    <svg class="avatar portrait-you" viewBox="0 0 44 44" aria-hidden="true">
      <rect width="44" height="44" />
      <path d="M22 23a8 8 0 1 0 0-16 8 8 0 0 0 0 16zM7 44c1-11 7-17 15-17s14 6 15 17z" />
    </svg>
  );
}

const ORDER: PieceSymbol[] = ['p', 'n', 'b', 'r', 'q'];

export function GameBar({ who, name, rating, color, taken, lead, ms, active, online }: {
  who: string; name: string; rating?: number | string; color: Color; taken: PieceSymbol[]; lead: number;
  ms?: number; active?: boolean; /** Friend games: whether their phone answers. */ online?: boolean;
}) {
  const theirs = color === 'white' ? 'b' : 'w';
  const low = ms !== undefined && ms < 20_000;
  return (
    <div class={`gbar${active ? ' active' : ''}${low ? ' low' : ''}`}>
      <span class="gbar-face">
        <Portrait id={who} />
        {online !== undefined && <i class={`dot-link${online ? ' on' : ''}`} role="img" aria-label={online ? 'Connected' : 'Not connected'} />}
      </span>
      <span class="gbar-who">
        <span class="gbar-name"><b>{name}</b>{rating !== undefined && <em>{rating}</em>}</span>
        <span class="gbar-taken" aria-label={`Captured: ${taken.length}`}>
          {ORDER.map((t) => {
            const n = taken.filter((x) => x === t).length;
            return n > 0 && <span key={t}>{Array.from({ length: n }, (_, i) => <img key={i} src={pieceUrl(theirs + t.toUpperCase())} alt="" />)}</span>;
          })}
          {lead > 0 && <em>+{lead}</em>}
        </span>
      </span>
      {ms !== undefined && <time>{formatClock(ms)}</time>}
    </div>
  );
}

export function BarButton({ icon, label, onClick, disabled, accent, name }: {
  icon: IconName; label: string; onClick: () => void; disabled?: boolean; accent?: boolean; /** Fuller name for screen readers. */ name?: string;
}) {
  return (
    <button type="button" class={`bar-btn${accent ? ' accent' : ''}`} onClick={onClick} disabled={disabled} aria-label={name}>
      <Icon name={icon} size={22} /><span>{label}</span>
    </button>
  );
}

/** A portrait saying something. */
export function Bubble({ who, title, children, tone, action }: {
  who: string; title?: ComponentChildren; children?: ComponentChildren; tone?: 'good' | 'warn' | 'bad'; action?: ComponentChildren;
}) {
  return (
    <div class="bubble">
      <Portrait id={who} />
      <div class={`bubble-say${tone ? ` ${tone}` : ''}`}>
        {title && <strong>{title}</strong>}
        {children && <p>{children}</p>}
      </div>
      {action}
    </div>
  );
}

/** One line under the bubble or in its place. */
export const Status = ({ title, text }: { title: string; text?: ComponentChildren }) => (
  <p class="gstatus"><strong>{title}</strong>{text && <span>{text}</span>}</p>
);
