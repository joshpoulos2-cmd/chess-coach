/** Arrows and circles drawn by hand over any board. */
import { Chess, type Square } from 'chess.js';
import { useEffect, useRef, useState } from 'preact/hooks';
import { squareAt, toggle } from '../core/shapes';
import type { Brush, Shape } from '../core/study';
import type { Color } from '../core/types';
import { Button } from './common';
import { Arrow } from './Overlay';
import '../styles/deep.css';

const BRUSHES: [Brush, string][] = [['green', 'Green'], ['red', 'Red'], ['blue', 'Blue'], ['yellow', 'Yellow']];
const HOLD = 500;
const SLOP = 10;

export interface Draw {
  on: boolean; brush: Brush; shapes: Shape[];
  set: (on: boolean) => void; pick: (b: Brush) => void; add: (s: Shape) => void; clear: () => void;
}

/**
 * Drawing state. Shapes are kept per position (`key`) while the screen is open, unless `own`
 * says where they live instead.
 */
export function useDraw(key: string, own?: { shapes: Shape[]; add: (s: Shape) => void; clear: () => void }): Draw {
  const [on, set] = useState(false);
  const [brush, pick] = useState<Brush>('green');
  const [all, setAll] = useState<Record<string, Shape[]>>({});
  return {
    on, brush, set, pick,
    shapes: own?.shapes ?? all[key] ?? [],
    add: own?.add ?? ((s) => setAll((a) => ({ ...a, [key]: toggle(a[key] ?? [], s) }))),
    clear: own?.clear ?? (() => setAll((a) => ({ ...a, [key]: [] }))),
  };
}

const at = (sq: string, o: Color): [number, number] => {
  const f = sq.charCodeAt(0) - 97;
  const r = Number(sq[1]) - 1;
  return o === 'white' ? [f + 0.5, 7.5 - r] : [7.5 - f, r + 0.5];
};

/**
 * Lies inside a square board. Off, it lets every touch through and only watches for a long press
 * on an empty square (when `fen` is given). On, it takes the board's touches for drawing.
 */
export function DrawLayer({ draw, orientation, fen }: { draw: Draw; orientation: Color; fen?: string }) {
  const el = useRef<HTMLDivElement>(null);
  const [live, setLive] = useState<{ from: string; to: string } | null>(null);
  const start = useRef<{ id: number; from: string } | null>(null);
  const latest = useRef({ draw, orientation, fen });
  latest.current = { draw, orientation, fen };

  const square = (e: PointerEvent) => {
    const r = el.current!.getBoundingClientRect();
    return squareAt((e.clientX - r.left) / r.width, (e.clientY - r.top) / r.height, latest.current.orientation);
  };

  // Long press: watched on the board itself, never taken from it.
  useEffect(() => {
    const board = el.current?.parentElement;
    if (!board || draw.on || !fen) return;
    let timer = 0;
    let from = { x: 0, y: 0 };
    const cancel = () => clearTimeout(timer);
    const down = (e: PointerEvent) => {
      cancel();
      // A second finger, a selected piece or a pressed piece all mean the user is playing.
      if (!e.isPrimary || e.button !== 0 || board.querySelector('square.selected, .promo')) return;
      const sq = square(e);
      if (!sq || new Chess(latest.current.fen!, { skipValidation: true }).get(sq as Square)) return;
      from = { x: e.clientX, y: e.clientY };
      timer = window.setTimeout(() => { latest.current.draw.set(true); navigator.vibrate?.(15); }, HOLD);
    };
    const move = (e: PointerEvent) => { if (Math.hypot(e.clientX - from.x, e.clientY - from.y) > SLOP) cancel(); };
    board.addEventListener('pointerdown', down, true);
    // On the window, so a finger that slides off the board still cancels.
    window.addEventListener('pointermove', move, true);
    window.addEventListener('pointerup', cancel, true);
    window.addEventListener('pointercancel', cancel, true);
    return () => {
      cancel();
      board.removeEventListener('pointerdown', down, true);
      window.removeEventListener('pointermove', move, true);
      window.removeEventListener('pointerup', cancel, true);
      window.removeEventListener('pointercancel', cancel, true);
    };
  }, [draw.on, fen]);

  const stop = () => { start.current = null; setLive(null); };
  useEffect(stop, [draw.on, fen]);

  const shapes = live
    ? [...draw.shapes, { from: live.from, ...(live.to === live.from ? {} : { to: live.to }), color: draw.brush }]
    : draw.shapes;
  return (
    <div ref={el} class={`drawlayer${draw.on ? ' on' : ''}`}
      onPointerDown={!draw.on ? undefined : (e) => {
        const sq = square(e);
        if (!e.isPrimary || e.button !== 0 || !sq) return;
        e.preventDefault();
        try { e.currentTarget.setPointerCapture(e.pointerId); } catch { /* already gone */ }
        start.current = { id: e.pointerId, from: sq };
        setLive({ from: sq, to: sq });
      }}
      onPointerMove={!draw.on ? undefined : (e) => {
        const s = start.current;
        const sq = square(e);
        if (s?.id === e.pointerId && sq) setLive({ from: s.from, to: sq });
      }}
      onPointerUp={!draw.on ? undefined : (e) => {
        const s = start.current;
        if (s?.id !== e.pointerId) return;
        const sq = square(e);
        stop();
        // Letting go off the board cancels.
        if (sq) draw.add({ from: s.from, ...(sq === s.from ? {} : { to: sq }), color: draw.brush });
      }}
      onPointerCancel={stop}>
      <svg class="shapes" viewBox="0 0 8 8" aria-hidden="true">
        {shapes.map((s) => (s.to
          ? <Arrow key={s.from + s.to} from={s.from} to={s.to} o={orientation} width={0.17} head={0.42} cls={s.color} />
          : <circle key={s.from} class={s.color} cx={at(s.from, orientation)[0]} cy={at(s.from, orientation)[1]} r={0.45} />))}
      </svg>
    </div>
  );
}

/** Colours, clear and done. */
export function DrawBar({ draw }: { draw: Draw }) {
  return (
    <div class="drawbar">
      <div class="drawbar-row">
        {BRUSHES.map(([b, name]) => (
          <button type="button" key={b} class={`swatch ${b}${draw.brush === b ? ' on' : ''}`} aria-label={name}
            aria-pressed={draw.brush === b} onClick={() => draw.pick(b)}><i /></button>
        ))}
        <Button disabled={!draw.shapes.length} onClick={draw.clear}>Clear</Button>
        <Button variant="primary" onClick={() => draw.set(false)}>Done</Button>
      </div>
      <p class="muted small">Drag for an arrow, tap for a circle. Draw it again to remove it.</p>
    </div>
  );
}

export const DrawButton = ({ draw }: { draw: Draw }) =>
  <Button variant={draw.on ? 'primary' : 'ghost'} icon="draw" label="Draw on the board" onClick={() => draw.set(!draw.on)} />;
