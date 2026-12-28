// The picture of a place in the app: a solid drawing on a coloured tile. A place keeps its picture and colour
// wherever it is named, so that it can be found without reading.
import type { ComponentChildren } from 'preact';
import '../styles/place.css';
import { PIECES } from './themeIcons';

type Hue = 'green' | 'orange' | 'teal' | 'blue' | 'purple' | 'gold' | 'red' | 'grey';

const Line = ({ d, w = 2.6 }: { d: string; w?: number }) =>
  <path d={d} fill="none" stroke="currentColor" stroke-width={w} stroke-linecap="round" stroke-linejoin="round" />;
/** Drawn in the colour of the tile, on top of a white shape. */
const Cut = ({ d, w = 2.2 }: { d: string; w?: number }) =>
  <path d={d} fill="none" stroke="var(--place)" stroke-width={w} stroke-linecap="round" stroke-linejoin="round" />;
const Star = ({ x, y, r, cut }: { x: number; y: number; r: number; cut?: boolean }) => (
  <polygon fill={cut ? 'var(--place)' : 'currentColor'} points={Array.from({ length: 10 }, (_, i) => {
    const a = -Math.PI / 2 + (i * Math.PI) / 5, q = i % 2 ? r * 0.46 : r;
    return `${(x + q * Math.cos(a)).toFixed(2)},${(y + q * Math.sin(a)).toFixed(2)}`;
  }).join(' ')} />
);
const person = (x: number, s: number) => (
  <g transform={`translate(${x} 0) scale(${s})`}><circle cx="8" cy="7" r="4.200" /><path d="M0 20.500c0-5 3.400-7.500 8-7.500s8 2.500 8 7.500z" /></g>
);
const calendar = <><rect x="2.500" y="4" width="19" height="17.500" rx="3" /><Line d="M7.500 2.500v3M16.500 2.500v3" /><Cut d="M3.500 9h17" w={1.6} /></>;
const lens = <><circle cx="10" cy="10" r="6.700" fill="none" stroke="currentColor" stroke-width="3" /><Line d="M15.500 15.500l5.500 5.500" w={3.6} /></>;
const clock = <><circle cx="12" cy="12" r="10" /><Cut d="M12 6.500V12l3.800 2.500" /></>;
const shield = <path d="M12 1.500l8.500 3v6.500c0 5.500-3.500 9.500-8.500 11.500-5-2-8.500-6-8.500-11.500V4.500z" />;
const book = <path d="M2 4c4 0 7 .5 9.200 2.500V21C9 19.300 6 19 2 19zm20 0c-4 0-7 .5-9.200 2.500V21c2.200-1.700 5.200-2 9.200-2z" />;
const cup = <><path d="M6 2.500h12V9a6 6 0 0 1-12 0z" /><Line d="M6 5H2.800c0 3.500 1 5.500 4 6M18 5h3.200c0 3.500-1 5.500-4 6" w={2} /><path d="M10.700 14h2.600v4h3.200v3.500h-9V18h3.200z" /></>;
const bars = <><rect x="2.500" y="12" width="5" height="9.500" rx="1.300" /><rect x="9.500" y="3" width="5" height="18.500" rx="1.300" /><rect x="16.500" y="8" width="5" height="13.500" rx="1.300" /></>;
const scales = <><Line d="M12 3v17M7 21h10M4 6.500h16" w={2.2} /><path d="M4.500 7L.8 14.500a3.800 3.800 0 0 0 7.400 0zM19.500 7l-3.700 7.500a3.800 3.800 0 0 0 7.400 0z" /></>;
const eye = <><path d="M.8 12S4.500 4.500 12 4.500 23.200 12 23.200 12 19.500 19.500 12 19.500.8 12 .8 12z" /><circle cx="12" cy="12" r="4.200" fill="var(--place)" /><circle cx="12" cy="12" r="1.800" /></>;
const board = (
  <><rect x="2.500" y="2.500" width="19" height="19" rx="3" />
    <path fill="var(--place)" d="M9 4.500h5.500V9.500H9zM4.500 9.500H9v5H4.500zM14.500 9.500h5v5h-5zM9 14.500h5.500v5H9z" /></>
);
const target = <><circle cx="12" cy="12" r="10" /><circle cx="12" cy="12" r="5" fill="none" stroke="var(--place)" stroke-width="2.400" /><circle cx="12" cy="12" r="1.600" fill="var(--place)" /></>;
const bolt = <path d="M14 1L4 13.500h6.200L8.500 23 20 9.500h-6.500z" />;
const flag = <><path d="M4.500 2h2.800v20H4.500z" /><path d="M7.300 3H21l-3.300 5 3.300 5H7.300z" /></>;
const piece = (name: keyof typeof PIECES) => <path d={PIECES[name]} fill-rule="evenodd" />;

const PLACES = {
  // Playing: green.
  play: ['green', piece('knight')],
  bots: ['green', <><rect x="3" y="7" width="18" height="13.500" rx="4" /><path d="M10.900 3.500h2.200V8h-2.200z" /><circle cx="12" cy="3" r="2" /><circle cx="8.500" cy="13" r="2" fill="var(--place)" /><circle cx="15.500" cy="13" r="2" fill="var(--place)" /><Cut d="M9 17.200h6" w={1.6} /></>],
  games: ['green', <><rect x="2.500" y="3.500" width="19" height="4.600" rx="1.500" /><rect x="2.500" y="9.800" width="19" height="4.600" rx="1.500" /><rect x="2.500" y="16.100" width="19" height="4.600" rx="1.500" /></>],
  friend: ['blue', <>{person(0.5, 0.8)}{person(10.5, 0.8)}</>],
  onePhone: ['blue', <><rect x="6" y="1.500" width="12" height="21" rx="3" /><Cut d="M10.500 19h3" w={1.8} /></>],
  twoPhones: ['blue', <><rect x="1.500" y="3.500" width="9" height="17" rx="2.500" /><rect x="13.500" y="3.500" width="9" height="17" rx="2.500" /></>],
  odds: ['gold', scales],
  // Puzzles and drills: orange and red.
  puzzles: ['orange', <path d="M4 7h5.300c-1.600-5 6-5 4.400 0H19v5.300c5-1.600 5 6 0 4.400V22H4v-5.300c4 1.600 4-6 0-4.400z" />],
  daily: ['orange', <>{calendar}<Star x={12} y={15.300} r={4.600} cut /></>],
  sets: ['orange', target],
  history: ['orange', clock],
  coords: ['orange', board],
  trainers: ['red', <><rect x="4" y="5.500" width="4.200" height="13" rx="1.600" /><rect x="15.800" y="5.500" width="4.200" height="13" rx="1.600" /><rect x="1" y="8.500" width="3.500" height="7" rx="1.300" /><rect x="19.500" y="8.500" width="3.500" height="7" rx="1.300" /><rect x="7.500" y="10.500" width="9" height="3" /></>],
  mistakes: ['red', target],
  quick: ['red', bolt],
  clock: ['red', clock],
  safe: ['red', shield],
  eye: ['red', eye],
  squares: ['red', board],
  knight: ['red', piece('knight')],
  judge: ['red', scales],
  win: ['red', cup],
  reminder: ['red', <><path d="M12 2a6.500 6.500 0 0 1 6.500 6.500c0 5 1 7 2.500 8.500H3c1.500-1.500 2.500-3.500 2.500-8.500A6.500 6.500 0 0 1 12 2z" /><path d="M9 18.500h6a3 3 0 0 1-6 0z" /></>],
  // Learning: teal, as on the Learn trail.
  learn: ['teal', book],
  openings: ['teal', flag],
  endgames: ['teal', piece('king')],
  patterns: ['teal', piece('queen')],
  model: ['teal', <path d="M2 6.500l5 4L12 3l5 7.500 5-4L20 20H4z" />],
  tree: ['teal', <><Line d="M12 20V13M12 13L5.500 7M12 13l6.500-6" /><circle cx="12" cy="20" r="2.800" /><circle cx="5" cy="5.500" r="3.200" /><circle cx="19" cy="5.500" r="3.200" /></>],
  studies: ['teal', <><path d="M5.500 2h13a2 2 0 0 1 2 2v16a2 2 0 0 1-2 2h-13z" /><path d="M2.500 5h4v2.600h-4zM2.500 10.700h4v2.600h-4zM2.500 16.400h4V19h-4z" /><Cut d="M11 7.500h6M11 11.500h6" w={1.800} /></>],
  glossary: ['teal', <><Line d="M2.500 19L8 5l5.500 14M4.500 14.500h7" w={2.8} /><circle cx="18" cy="15.500" r="3" fill="none" stroke="currentColor" stroke-width="2.600" /><Line d="M21.500 12v7.500" /></>],
  // Looking back at games: blue.
  review: ['blue', <>{lens}<Star x={10} y={10.200} r={4.300} /></>],
  analysis: ['blue', lens],
  import: ['blue', <><Line d="M12 2.500v11M7 9l5 5 5-5" w={3.200} /><path d="M2.500 14.500h3.200V19h12.600v-4.500h3.200V22h-19z" /></>],
  editor: ['blue', board],
  // How you are doing: purple. What you have reached: gold.
  stats: ['purple', bars],
  insights: ['purple', <><path d="M12 1.500a7.500 7.500 0 0 0-4.300 13.600c.8.700 1.300 1.500 1.300 2.400h6c0-.9.5-1.700 1.300-2.400A7.500 7.500 0 0 0 12 1.500z" /><rect x="9" y="18.700" width="6" height="1.800" rx=".9" /><rect x="10" y="21.300" width="4" height="1.700" rx=".8" /></>],
  ratings: ['purple', <Star x={12} y={12.800} r={11} />],
  report: ['purple', <>{calendar}<Cut d="M8 18v-2.500M12 18v-5.500M16 18v-4" /></>],
  cards: ['purple', <><Line d="M20 11.500a8.200 8.200 0 1 0-2.300 6.300" w={3} /><path d="M22.500 4v9h-9z" /></>],
  ladder: ['gold', <path d="M2 22v-5.500h5V12h5V7.500h5V3h5v19z" />],
  milestones: ['gold', cup],
  test: ['gold', flag],
  boss: ['gold', <path d="M2 6.500l5 4L12 3l5 7.500 5-4L20 20H4z" />],
  // The tab bar's own: home and more.
  home: ['green', <path d="M12 2L1.500 11h3V21.500h5.500V15h4v6.500h5.500V11h3z" />],
  more: ['grey', <Line d="M3.500 6h17M3.500 12h17M3.500 18h17" w={3} />],
  // The app itself: grey.
  settings: ['grey', <>{Array.from({ length: 4 }, (_, i) => <rect key={i} x="9.700" y="1" width="4.600" height="22" rx="1.500" transform={`rotate(${i * 45} 12 12)`} />)}<circle cx="12" cy="12" r="7.800" /><circle cx="12" cy="12" r="3.400" fill="var(--place)" /></>],
  defaults: ['grey', <><Line d="M3 7h18M3 17h18" /><circle cx="15.500" cy="7" r="3.600" /><circle cx="8.500" cy="17" r="3.600" /></>],
  backup: ['grey', <><path d="M6.500 20a5.500 5.500 0 0 1-.8-10.900 6.500 6.500 0 0 1 12.500 1.200A5 5 0 0 1 18 20z" /><Cut d="M9 14.200l2.300 2.300 4-4.300" /></>],
  about: ['grey', <><circle cx="12" cy="12" r="10.500" /><Cut d="M12 11.200v5.600" w={2.8} /><circle cx="12" cy="7.300" r="1.700" fill="var(--place)" /></>],
  search: ['grey', lens],
} satisfies Record<string, [Hue, ComponentChildren]>;

export type PlaceName = keyof typeof PLACES;

export function Place({ name, size = 36 }: { name: PlaceName; size?: number }) {
  const [hue, art] = PLACES[name];
  return (
    <span class={`place ${hue}`} style={{ width: `${size}px`, height: `${size}px` }}>
      <svg width={size * 0.6} height={size * 0.6} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">{art}</svg>
    </span>
  );
}
/** The drawing alone, in the colour of the text around it. */
export const PlaceArt = ({ name, size = 24 }: { name: PlaceName; size?: number }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">{PLACES[name][1]}</svg>
);
/** The same tile round a drawing of its own, such as a track's. */
export function PlaceTile({ hue, size = 36, children }: { hue: Hue; size?: number; children: ComponentChildren }) {
  return <span class={`place ${hue}`} style={{ width: `${size}px`, height: `${size}px` }}>{children}</span>;
}
export const PLACE_NAMES = Object.keys(PLACES) as PlaceName[];
