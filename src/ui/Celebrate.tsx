// A short burst of small pawns and squares. It takes no taps, is not read out, and removes itself.
import { render } from 'preact';
import { store } from '../app';
import { cheering, type Burst } from '../core/cheer';
import { play } from '../core/sound';
import './celebrate.css';

/** The wooden board's light and dark, green and gold. */
const TONES = ['#d9bf8c', '#94693f', 'var(--accent)', '#f2bd3d'];
export const still = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

const between = (a: number, b: number) => a + Math.random() * (b - a);

function Shapes({ size }: { size: Burst }) {
  const big = size === 'big';
  const n = big ? 28 : 12;
  return (
    <>
      {Array.from({ length: n }, (_, i) => {
        // Spread evenly from side to side, so that no burst comes out lopsided.
        const x = ((i + Math.random()) / n - 0.5) * (big ? 92 : 62);
        const style = {
          '--x': `${x.toFixed(1)}vw`, '--up': `${-between(big ? 12 : 8, big ? 34 : 20).toFixed(1)}vh`,
          '--down': `${between(6, big ? 22 : 14).toFixed(1)}vh`, '--turn': `${Math.round(between(-420, 420))}deg`,
          color: TONES[(i + (i >> 2)) % TONES.length], '--size': `${Math.round(between(13, big ? 22 : 18))}px`,
        };
        return (
          <span key={i} style={style}>
            {i % 2 ? <b /> : (
              <svg viewBox="0 0 20 24"><path d="M10 1a5 5 0 0 1 3.2 8.8l2.3 1.7v2h-2.6c.2 3 1.4 5 3.6 6.5V23h-13v-3c2.2-1.5 3.4-3.5 3.6-6.5H4.5v-2l2.3-1.7A5 5 0 0 1 10 1z" /></svg>
            )}
          </span>
        );
      })}
    </>
  );
}

let showing: { size: Burst; end: () => void } | null = null;

/**
 * One burst at a time: a big one takes the place of a small one, and nothing else is added to it.
 * False when celebrations are off, so that the caller can make its usual sound.
 */
export function celebrate(size: Burst): boolean {
  if (!cheering(store.data.profile.settings)) return false;
  if (showing && (showing.size === 'big' || size === 'small')) return true;
  showing?.end();
  if (size === 'big') play('flourish');
  if (still()) return true;
  const box = document.createElement('div');
  box.className = `burst ${size}`;
  box.setAttribute('aria-hidden', 'true');
  document.body.appendChild(box);
  render(<Shapes size={size} />, box);
  const end = () => {
    clearTimeout(timer);
    render(null, box);
    box.remove();
    showing = null;
  };
  const timer = setTimeout(end, 1250);
  showing = { size, end };
  return true;
}
