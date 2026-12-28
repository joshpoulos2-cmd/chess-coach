import { pieceUrl } from './piece';
import type { ComponentChildren } from 'preact';
import { useLayoutEffect, useMemo, useRef, useState } from 'preact/hooks';
import { PATH_THEMES } from '../core/puzzlePath';
import { themeLabel } from '../core/stats';
import { ThemeIcon } from './themeIcons';
import { Icon } from './icons';
import { Avatar } from './Avatar';

/** Distance between neighbouring tiles, matched by the floor pattern in puzzletab.css. */
const DX = 87, DY = 70;
const X = [0, 1, 0, -1];
const AHEAD = 12;
const DECOR = ['wN', 'wB', 'wR', 'wP', 'wK', 'wQ'];

export const roundOf = (level: number) => Math.floor((level - 1) / PATH_THEMES.length) + 1;
export const themeAt = (level: number) => PATH_THEMES[(level - 1) % PATH_THEMES.length]!;

/** A diamond tile: a rounded square turned and flattened, with a thick lower edge. */
export function Tile({ theme, state, size = 128, face: who }: {
  theme: string; state: 'done' | 'now' | 'later'; size?: number; /** A portrait in place of the glyph. */ face?: string;
}) {
  const face = (y: number, cls: string) =>
    <rect class={cls} x="-47" y="-47" width="94" height="94" rx="15" transform={`translate(64 ${y}) scale(1 0.780) rotate(45)`} />;
  return (
    <svg class={`pzt-tile ${state}`} width={size} height={size * 0.875} viewBox="0 0 128 112" aria-hidden="true">
      {state === 'now' && <ellipse class="pzt-halo" cx="64" cy="58" rx="64" ry="54" fill="url(#pzt-halo)" />}
      {face(61, 'pzt-edge')}
      {face(52, 'pzt-face')}
      <g class="pzt-glyph" transform="translate(42 30)">
        {who ? <svg class="pzt-face-of" width="44" height="44"><Avatar id={who} /></svg> : theme === 'flag' || theme === 'play' ? <Icon name={theme} size={44} /> : <ThemeIcon theme={theme} size={44} />}
      </g>
    </svg>
  );
}

export interface TrailItem { key: string; h: number; draw: () => ComponentChildren }

/** Where a tile sits left or right of the middle, by its place in the trail. */
export const trailX = (i: number) => X[i % 4]! * DX;

export function Decor({ i, later }: { i: number; later: boolean }) {
  const x = X[i % 4]!;
  return x === 0 ? null : (
    <img class={`pzt-piece${later ? ' later' : ''}`} alt="" draggable={false}
      src={pieceUrl(DECOR[(i >> 1) % DECOR.length]!)}
      style={{ left: `calc(50% + ${-x * DX * 1.3}px)` }} />
  );
}

/** A winding trail, centred on item `at`. It climbs from the bottom, or with `down` runs from the top so that headings come first. */
export function Trail({ items, at, label, down }: { items: TrailItem[]; at: number; label: string; down?: boolean }) {
  const box = useRef<HTMLDivElement>(null);
  /** y of the centre of each item, measured from the top of the trail. */
  const { ys, height } = useMemo(() => {
    const height = items.reduce((sum, x) => sum + x.h, 100);
    let below = 35;
    return { height, ys: items.map((x) => { const y = below + x.h / 2; below += x.h; return down ? y : height - y; }) };
  }, [items.map((x) => x.h).join(), down]);
  const [view, setView] = useState<[number, number] | null>(null);

  // Only the items near the screen are drawn, so a long trail costs no more than a short one.
  const look = () => {
    const el = box.current;
    if (!el) return; // a late scroll event after leaving the screen
    const lo = Math.floor(el.scrollTop / DY) * DY - 3 * DY;
    const hi = Math.ceil((el.scrollTop + el.clientHeight) / DY) * DY + 3 * DY;
    setView((v) => (v && v[0] === lo && v[1] === hi ? v : [lo, hi]));
  };
  // Opens on your place, and stays there if the space for the trail changes.
  useLayoutEffect(() => {
    const el = box.current!;
    const centre = () => {
      el.scrollTop = (ys[at] ?? height) - el.clientHeight * (down ? 0.42 : 0.58);
      look();
    };
    centre();
    const watch = new ResizeObserver(centre);
    watch.observe(el);
    return () => watch.disconnect();
  }, [at, height]);

  const shown = view ? items.flatMap((x, i) => (ys[i]! >= view[0] && ys[i]! <= view[1] ? [i] : [])) : [];
  return (
    <div class="pzt" ref={box} onScroll={look}>
      <svg width="0" height="0" aria-hidden="true" class="pzt-defs">
        <radialGradient id="pzt-halo">
          <stop offset="35%" stop-color="#ffd23f" stop-opacity="0.75" />
          <stop offset="100%" stop-color="#ffd23f" stop-opacity="0" />
        </radialGradient>
      </svg>
      <ol class={`pzt-floor${down ? ' down' : ''}`} style={{ height: `${height}px` }} aria-label={label}>
        {(down ? shown : shown.reverse()).map((i) => <li key={items[i]!.key} style={{ top: `${ys[i]}px` }}>{items[i]!.draw()}</li>)}
      </ol>
    </div>
  );
}

export function PuzzleTrail({ level, onPick }: { level: number; onPick: (level: number) => void }) {
  const items = Array.from({ length: level + AHEAD }, (_, i): TrailItem => {
    const n = i + 1;
    const state = n < level ? 'done' : n === level ? 'now' : 'later';
    return {
      key: String(n), h: DY, draw: () => (
        <>
          <Decor i={i} later={n > level} />
          {n > 1 && i % PATH_THEMES.length === 0 && <span class="pzt-round" style={{ left: `calc(50% + ${DX * 1.3}px)` }}>Round {roundOf(n)}</span>}
          <button type="button" class={`pzt-stop ${state}`} style={{ left: `calc(50% + ${trailX(i)}px)` }} onClick={() => onPick(n)}
            aria-current={state === 'now' ? 'step' : undefined}
            aria-label={`Level ${n}, ${themeLabel(themeAt(n))}, ${state === 'done' ? 'passed' : state === 'now' ? 'your level' : 'ahead'}`}>
            <Tile theme={themeAt(n)} state={state} />
            {state === 'now' && <span class="pzt-next">Here</span>}
          </button>
        </>
      ),
    };
  });
  return <Trail items={items} at={level - 1} label="Puzzle trail" />;
}
