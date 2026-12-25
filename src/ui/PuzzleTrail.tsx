import { useLayoutEffect, useRef, useState } from 'preact/hooks';
import { PATH_THEMES } from '../core/puzzlePath';
import { themeLabel } from '../core/stats';
import { ThemeIcon } from './themeIcons';

/** Distance between neighbouring tiles, matched by the floor pattern in puzzletab.css. */
const DX = 87, DY = 70;
const X = [0, 1, 0, -1];
const AHEAD = 12;
const DECOR = ['wN', 'wB', 'wR', 'wP', 'wK', 'wQ'];

export const roundOf = (level: number) => Math.floor((level - 1) / PATH_THEMES.length) + 1;
export const themeAt = (level: number) => PATH_THEMES[(level - 1) % PATH_THEMES.length]!;

/** A diamond tile: a rounded square turned and flattened, with a thick lower edge. */
export function Tile({ theme, state, size = 128 }: { theme: string; state: 'done' | 'now' | 'later'; size?: number }) {
  const face = (y: number, cls: string) =>
    <rect class={cls} x="-47" y="-47" width="94" height="94" rx="15" transform={`translate(64 ${y}) scale(1 0.780) rotate(45)`} />;
  return (
    <svg class={`pzt-tile ${state}`} width={size} height={size * 0.875} viewBox="0 0 128 112" aria-hidden="true">
      {state === 'now' && <ellipse class="pzt-halo" cx="64" cy="58" rx="64" ry="54" fill="url(#pzt-halo)" />}
      {face(61, 'pzt-edge')}
      {face(52, 'pzt-face')}
      <g class="pzt-glyph" transform="translate(42 30)"><ThemeIcon theme={theme} size={44} /></g>
    </svg>
  );
}

export function PuzzleTrail({ level, onPick }: { level: number; onPick: (level: number) => void }) {
  const box = useRef<HTMLDivElement>(null);
  const top = level + AHEAD;
  const height = top * DY + 100;
  const [range, setRange] = useState<[number, number]>([Math.max(1, level - 8), Math.min(top, level + 8)]);
  /** y of the centre of a level's tile, measured from the top of the trail. */
  const y = (n: number) => height - DY - (n - 1) * DY;

  // Only the levels near the screen are drawn, so a long trail costs no more than a short one.
  const look = () => {
    const el = box.current;
    if (!el) return; // a late scroll event after leaving the screen
    const lo = Math.max(1, Math.floor((height - el.scrollTop - el.clientHeight) / DY) - 3);
    const hi = Math.min(top, Math.ceil((height - el.scrollTop) / DY) + 3);
    setRange((r) => (r[0] === lo && r[1] === hi ? r : [lo, hi]));
  };
  // Opens on your level, and stays there if the space for the trail changes.
  useLayoutEffect(() => {
    const el = box.current!;
    const centre = () => {
      el.scrollTop = y(level) - el.clientHeight * 0.58;
      look();
    };
    centre();
    const watch = new ResizeObserver(centre);
    watch.observe(el);
    return () => watch.disconnect();
  }, [level]);

  const rows = Array.from({ length: Math.max(0, range[1] - range[0] + 1) }, (_, i) => range[0] + i);
  return (
    <div class="pzt" ref={box} onScroll={look}>
      <svg width="0" height="0" aria-hidden="true" class="pzt-defs">
        <radialGradient id="pzt-halo">
          <stop offset="35%" stop-color="#ffd23f" stop-opacity="0.75" />
          <stop offset="100%" stop-color="#ffd23f" stop-opacity="0" />
        </radialGradient>
      </svg>
      <ol class="pzt-floor" style={{ height: `${height}px` }} aria-label="Puzzle trail">
        {[...rows].reverse().map((n) => {
          const x = X[(n - 1) % 4]!;
          const state = n < level ? 'done' : n === level ? 'now' : 'later';
          const first = n > 1 && (n - 1) % PATH_THEMES.length === 0;
          return (
            <li key={n} style={{ top: `${y(n)}px` }}>
              {x !== 0 && (
                <img class={`pzt-piece${n > level ? ' later' : ''}`} alt="" draggable={false}
                  src={`${import.meta.env.BASE_URL}pieces/staunty/${DECOR[(n >> 1) % DECOR.length]}.svg`}
                  style={{ left: `calc(50% + ${-x * DX * 1.3}px)` }} />
              )}
              {first && <span class="pzt-round" style={{ left: `calc(50% + ${DX * 1.3}px)` }}>Round {roundOf(n)}</span>}
              <button type="button" class={`pzt-stop ${state}`} style={{ left: `calc(50% + ${x * DX}px)` }} onClick={() => onPick(n)}
                aria-current={state === 'now' ? 'step' : undefined}
                aria-label={`Level ${n}, ${themeLabel(themeAt(n))}, ${state === 'done' ? 'passed' : state === 'now' ? 'your level' : 'ahead'}`}>
                <Tile theme={themeAt(n)} state={state} />
                {state === 'now' && <span class="pzt-next">Next</span>}
              </button>
            </li>
          );
        })}
      </ol>
    </div>
  );
}
