import { useEffect, useLayoutEffect, useRef } from 'preact/hooks';
import { moveNumber } from '../core/lines';
import { play } from '../core/sound';
import { stepSound } from '../core/stepSound';
import type { MoveClass } from '../core/types';
import { Icon } from './icons';
import '../styles/movenav.css';

/** An arrow held down starts to repeat after the first wait and then moves on every second one. */
const HOLD = 350;
const REPEAT = 110;

const still = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

export interface MoveNavProps {
  startFen: string;
  sans: string[];
  /** Moves played in the position shown. */
  at: number;
  onPick: (ply: number) => void;
  /** In a game under way, the ply of the present position. */
  live?: number;
  /** A reviewed move's grade: its colour, and the mark so that it is not told by colour alone. */
  mark?: (i: number) => { cls: MoveClass; text: string; name: string } | null;
  /** The time taken over a move. */
  note?: (i: number) => string | null;
  chip?: string;
  /** Said while there are no moves. */
  empty?: string;
  disabled?: boolean;
}

/** Steps through a game: an arrow, the moves, an arrow. */
export function MoveNav({ startFen, sans, at, onPick, live, mark, note, chip, empty, disabled }: MoveNavProps) {
  const strip = useRef<HTMLDivElement>(null);
  const holding = useRef(false);
  /** The strip has been laid out once, so it may glide from where it is. */
  const shown = useRef(false);
  const latest = useRef({ at, sans, onPick, disabled });
  latest.current = { at, sans, onPick, disabled };
  const past = live !== undefined && at < live;

  const pick = (to: number) => {
    const now = latest.current;
    const sound = stepSound(now.sans, now.at, to);
    if (now.disabled || !sound) return;
    play(sound);
    now.onPick(to);
  };
  /** False once there is nowhere further to go. */
  const step = (by: number) => {
    const to = latest.current.at + by;
    if (to < 0 || to > latest.current.sans.length) return false;
    pick(to);
    return true;
  };

  useLayoutEffect(() => {
    const el = strip.current!;
    const on = el.querySelector<HTMLElement>('.on');
    const left = on ? on.offsetLeft + on.offsetWidth / 2 - el.clientWidth / 2 : 0;
    el.scrollTo({ left, behavior: shown.current && !holding.current && !still() ? 'smooth' : 'auto' });
    shown.current = true;
  }, [at, sans.length, past, chip === undefined]);

  return (
    <div class="movenav">
      <Arrow dir={-1} label="Previous move" disabled={disabled || at <= 0} step={step} holding={holding} />
      <div class="mn-strip" ref={strip}>
        {!sans.length && <span class="mn-empty">{empty || 'No moves yet'}</span>}
        {sans.map((san, i) => {
          const number = moveNumber(startFen, i);
          const m = mark?.(i);
          const took = note?.(i);
          return (
            <span class="mn-item" key={i}>
              {number && <span class="mn-num">{number}</span>}
              <button type="button" class={at === i + 1 ? 'on' : ''} disabled={disabled} aria-current={at === i + 1 ? 'step' : undefined}
                aria-label={m ? `${san}, ${m.name}` : undefined} onClick={() => pick(i + 1)}>
                <span>{m && <i class={`dot ${m.cls}`} />}{san}{m?.text}{took && <small class="mv-time">{took}</small>}</span>
              </button>
            </span>
          );
        })}
      </div>
      {chip && <span class="strip-eval">{chip}</span>}
      {past && <button type="button" class="mn-now" aria-label="Back to the present position" onClick={() => pick(live)}><span>Now</span></button>}
      <Arrow dir={1} label="Next move" disabled={disabled || at >= sans.length} step={step} holding={holding} />
    </div>
  );
}

function Arrow({ dir, label, disabled, step, holding }: {
  dir: 1 | -1; label: string; disabled: boolean; step: (by: number) => boolean; holding: { current: boolean };
}) {
  const timer = useRef(0);
  /** The press already moved, so the click that ends it must not move again. */
  const pressed = useRef(false);
  const stop = () => {
    clearTimeout(timer.current);
    holding.current = false;
    removeEventListener('pointerup', stop);
    removeEventListener('pointercancel', stop);
  };
  useEffect(() => stop, []);
  const repeat = (wait: number) => {
    timer.current = window.setTimeout(() => {
      holding.current = true;
      if (step(dir)) repeat(REPEAT);
      else stop();
    }, wait);
  };
  return (
    <button type="button" class="mn-arrow" aria-label={label} disabled={disabled}
      onPointerDown={(e) => {
        if (e.button !== 0) return;
        // A finger is held by the button it started on unless it is let go of, and then leaving is noticed.
        if (e.currentTarget.hasPointerCapture(e.pointerId)) e.currentTarget.releasePointerCapture(e.pointerId);
        stop();
        pressed.current = true;
        addEventListener('pointerup', stop);
        addEventListener('pointercancel', stop);
        step(dir);
        repeat(HOLD);
      }}
      onPointerLeave={stop}
      onContextMenu={(e) => e.preventDefault()}
      // A click without a press is the keyboard or a screen reader.
      onClick={() => { if (pressed.current) pressed.current = false; else step(dir); }}>
      <Icon name={dir < 0 ? 'back' : 'next'} size={24} />
    </button>
  );
}
