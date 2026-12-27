/**
 * The bots' portraits: flat shapes on a 64x64 tile, put together from shared parts. Each bot is one
 * small entry in faces.ts. Back to front: hair behind, clothes, neck, head, face, hair, hat, props.
 */
import type { ComponentChildren } from 'preact';
import { FACES } from './faces';

const INK = '#2b1c22';
const WHITE = '#fffaf2';
const RED = '#b23a48';
const SILVER = '#cfd6dc';
const SILVER_DARK = '#98a3ad';

/** Skin, then its shade. */
const SKIN = [
  ['#f8d5bd', '#e2ab8e'], ['#efbd97', '#d5946c'], ['#dba074', '#bb7c52'],
  ['#bf8055', '#9c603b'], ['#99633f', '#774628'], ['#76492f', '#55321f'],
] as const;

export const COLOURS = {
  black: '#2a2227', brown: '#5b3825', chestnut: '#8c4a2a', ginger: '#cf6a2c', blond: '#e9bd5b', sand: '#b8925f',
  grey: '#a9a6ab', white: '#eeeae4', plum: '#6b3565', blue: '#3567a8', navy: '#25324f', sky: '#8cc3e0',
  teal: '#1f8a83', green: '#4d8a46', olive: '#6e6b2f', forest: '#24503a', mustard: '#e0a526', yellow: '#f6cf3a',
  orange: '#e8732c', red: '#c4403a', wine: '#6e1b33', pink: '#ea8f9f', cream: '#f3e6c8', tan: '#c69c6d',
  charcoal: '#3d3b45', lilac: '#b79ad6', mint: '#a8dcc0', lime: '#c8e63c',
} as const;
export type Colour = keyof typeof COLOURS;

const p = (d: string, fill: string) => <path d={d} fill={fill} />;
const line = (d: string, colour: string = INK, width = 2) =>
  <path d={d} fill="none" stroke={colour} stroke-width={width} stroke-linecap="round" stroke-linejoin="round" />;
const dot = (cx: number, cy: number, r: number, fill: string = INK) => <circle cx={cx} cy={cy} r={r} fill={fill} />;
const balls = (at: number[], fill: string) => {
  const out: ComponentChildren[] = [];
  for (let i = 0; i < at.length; i += 3) out.push(dot(at[i]!, at[i + 1]!, at[i + 2]!, fill));
  return <>{out}</>;
};

const HEADS = {
  oval: 'M32 13c9.5 0 15 7 15 17 0 11-7 18-15 18s-15-7-15-18c0-10 5.500-17 15-17z',
  round: 'M32 15c10 0 16.500 6.500 16.500 16S42 48 32 48s-16.500-7.500-16.500-17S22 15 32 15z',
  square: 'M32 14c10 0 15 5 15 14v9c0 7-6 11-15 11s-15-4-15-11v-9c0-9 5-14 15-14z',
  long: 'M32 12c9 0 13.500 6 13.500 15v11c0 6-6 11-13.500 11s-13.500-5-13.500-11V27c0-9 4.500-15 13.500-15z',
};

/** Hair as [behind the head, in front of it]. */
type Hair = (c: string) => [ComponentChildren, ComponentChildren];
const CAP = 'M16.500 31C14 17 22 10 32 10s18 7 15.500 21c-1.500-5-2.500-8-5-10-6 3-15 3.500-21 1-2.500 2-4 5-5 9z';
const HAIR = {
  none: () => [null, null],
  short: (c) => [null, p(CAP, c)],
  side: (c) => [null, p('M16.500 31C13 15 24 9 34 10c11 1 16 9 13.500 21-1-6-3-10-6-12-5 5-14 7-21 6-2 1-3 3-4 6z', c)],
  crop: (c) => [null, p('M17 27c0-10 7-15 15-15s15 5 15 15c-3-5-7-7-15-7s-12 2-15 7z', c)],
  quiff: (c) => [null, p('M16.500 30C15 19 19 14 24 13c1-6 12-9 18-4 4 3 7 9 5.500 21-1.500-6-3-9-6-10-8 1-15 0-19-2-3 2-5 6-6 12z', c)],
  tuft: (c) => [null, <>{p('M17 28c0-10 7-15.500 15-15.500S47 18 47 28c-3-5-8-8-15-8s-12 3-15 8z', c)}{p('M28 15c-1-5 3-9 9-8-3 1-3 3-2 4 3-1 6 0 7 3-5-1-9 1-14 1z', c)}</>],
  spikes: (c) => [null, p('M16 30l-2-11 6 2 0-9 8 5 5-9 4 9 9-4-1 9 6-1-3 10c-3-7-8-10-16-10s-13 3-16 9z', c)],
  bob: (c) => [p('M32 9C19 9 13 18 13 30v16c3 3 10 3 12 0h14c2 3 9 3 12 0V30C51 18 45 9 32 9z', c),
    p('M16 30c-1-13 6-19 16-19s17 6 16 19c-3-6-5-9-9-11-6 5-14 6-20 5-1 1-2 3-3 6z', c)],
  long: (c) => [p('M32 9C18 9 14 20 14 32c0 10-4 17-7 22 8 4 17 3 19-2h12c2 5 11 6 19 2-3-5-7-12-7-22C50 20 46 9 32 9z', c),
    p('M16.500 32C14 17 22 11 32 11s18 6 15.500 21c-2-9-7-14-14-17-2 6-9 10-16 11z', c)],
  curls: (c) => [balls([18, 20, 8, 46, 20, 8, 14, 32, 7.500, 50, 32, 7.500, 17, 42, 7, 47, 42, 7, 25, 13, 8, 39, 13, 8, 32, 12, 8], c),
    balls([21, 20, 5.500, 28, 16, 5.500, 36, 16, 5.500, 43, 20, 5.500], c)],
  afro: (c) => [balls([32, 23, 18, 19, 22, 10, 45, 22, 10, 17, 33, 7, 47, 33, 7, 24, 11, 8, 40, 11, 8], c),
    p('M17 29c0-10 7-16 15-16s15 6 15 16c-3-5-6-8-8-8-5 2-10 2-14 0-2 0-5 3-8 8z', c)],
  coils: (c) => [null, <>{balls([19, 22, 4.500, 23, 17, 5, 29, 14, 5, 36, 14, 5, 42, 17, 5, 45, 22, 4.500], c)}{p('M17 28c1-10 8-13 15-13s14 3 15 13c-4-5-8-7-15-7s-11 2-15 7z', c)}</>],
  bun: (c) => [dot(32, 9, 7.500, c), p('M16.500 31C14 18 22 12.500 32 12.500S50 18 47.500 31c-2-7-6-11-15.500-11S18.500 24 16.500 31z', c)],
  buns: (c) => [balls([17, 14, 7, 47, 14, 7], c), p(CAP, c)],
  tail: (c) => [p('M42 14c12-2 19 8 16 20-1 6 1 9 3 11-8 3-13-3-13-9 0-7 1-12-6-16z', c), p(CAP, c)],
  pigtails: (c) => [<>{p('M19 24C8 22 4 33 8 43c2 4 7 4 9 1-4-4-2-11 4-13z', c)}{p('M45 24c11-2 15 9 11 19-2 4-7 4-9 1 4-4 2-11-4-13z', c)}</>, p(CAP, c)],
  braid: (c) => [balls([47, 36, 5.500, 49, 44, 5, 50, 51.500, 4.500, 51, 58, 3.500], c), p(CAP, c)],
  locs: (c) => [<>{[14, 19, 45, 50].map((x) => <rect x={x - 3.500} y="20" width="7" height={x === 19 || x === 45 ? 33 : 26} rx="3.500" fill={c} />)}</>,
    <>{p('M16.500 29c0-12 7-18 15.500-18s15.500 6 15.500 18c-3-6-7-9-15.500-9s-12.500 3-15.500 9z', c)}{balls([22, 15, 4, 29, 12, 4, 36, 12, 4, 43, 15, 4], c)}</>],
  bald: (c) => [null, <>{p('M17 34c-4-3-4-11 0-15 0 5 2 7 3 8-2 2-2 4-3 7z', c)}{p('M47 34c4-3 4-11 0-15 0 5-2 7-3 8 2 2 2 4 3 7z', c)}</>],
  wild: (c) => [p('M22 40L6 42l8-7-11-7 11-3-8-12 13 3-1-11 10 7 6-10 5 9 9-8 1 11 13-3-7 11 10 4-10 5 7 8-14-1z', c),
    p('M17 27c1-7 4-9 6-9l1-5 5 4 3-6 4 6 5-4 1 6c3 1 4 4 5 8-4-4-9-6-15-6s-11 2-15 6z', c)],
  wisps: (c) => [null, <>{p('M18 34c-7-2-8-12-2-17-1 5 1 6 4 6-2 3-3 7-2 11z', c)}{p('M46 34c7-2 8-12 2-17 1 5-1 6-4 6 2 3 3 7 2 11z', c)}</>],
} satisfies Record<string, Hair>;

/** Clothes, over shoulders already filled with their colour. `c` is that colour, `o` the second one. */
const SHOULDERS = 'M7 64c1-11 10-15.500 25-15.500S56 53 57 64z';
const TOPS = {
  tee: (_c, o) => p('M24 49c2 7 14 7 16 0l-3-1H27z', o),
  shirt: (_c, o) => <>{p('M26 48l6 9 6-9z', o)}{p('M25 48l7 7-7 4-4-8z', WHITE)}{p('M39 48l-7 7 7 4 4-8z', WHITE)}</>,
  cardigan: (_c, o) => <>{p('M23 49l9 15 9-15z', o)}{dot(33, 61, 1.200, WHITE)}{dot(31.500, 57, 1.200, WHITE)}</>,
  hoodie: (_c, o) => <>{p('M19 50c2 11 24 11 26 0-4-4-6-3-7 0-2 5-10 5-12 0-1-3-3-4-7 0z', o)}{line('M29 57v6M35 57v6', WHITE, 1.500)}</>,
  jumper: (_c, o) => <rect x="24" y="46" width="16" height="7" rx="3.500" fill={o} />,
  jacket: (_c, o) => <>{p('M25 49l7 15 7-15z', o)}{p('M25 48l-5 5 7 3-3 3 8 5z', '#0003')}{p('M39 48l5 5-7 3 3 3-8 5z', '#0003')}</>,
  scoop: () => null,
  stripes: (_c, o) => <>{line('M13 57h38M10 62.500h44', o, 2.500)}</>,
  overalls: (_c, o) => <>{p('M22 64v-9h20v9z', o)}{line('M22 56l-3-7M42 56l3-7', o, 3)}{dot(25, 58, 1.400, COLOURS.yellow)}{dot(39, 58, 1.400, COLOURS.yellow)}</>,
  scarf: (_c, o) => <>{p('M20 48c4 8 20 8 24 0l2 5c-5 8-23 8-28 0z', o)}{p('M37 54l7 10h-8z', o)}</>,
  chef: () => <>{line('M26 49l12 15', '#0002', 2)}{dot(25, 57, 1.500)}{dot(25, 62, 1.500)}{dot(39, 57, 1.500)}{dot(39, 62, 1.500)}</>,
  vest: (c, o) => <>{p('M23 49l9 13 9-13z', o)}{line('M19 51v13M45 51v13', SILVER, 3.500)}{line('M9 62h46', SILVER, 3)}{line('M32 62v2', c, 2)}</>,
  tweed: (_c, o) => <>{p('M25 49l7 13 7-13z', WHITE)}{p('M25 49l7 3.500 7-3.500v8l-7-3.500-7 3.500z', o)}</>,
} satisfies Record<string, (c: string, o: string) => ComponentChildren>;

const eye = (x: number, kind: string, skin: number) => {
  const left = x < 32;
  if (kind === 'happy') return line(`M${x - 3} 32q3-4 6 0`);
  if (kind === 'shut') return line(`M${x - 3} 30.500q3 3.500 6 0`);
  if (kind === 'wide' || kind === 'side' || kind === 'tired' || kind === 'mad') {
    const big = kind === 'tired' || (kind === 'mad' && left);
    return <>
      {kind === 'tired' && line(`M${x - 4} 36q4 2.500 8 0`, '#7a4a7a88', 2)}
      <ellipse cx={x} cy="31" rx={big ? 5 : 4} ry={big ? 5 : 3.800} fill={WHITE} />
      {dot(x + (kind === 'side' ? 1.800 : 0), kind === 'tired' ? 32 : 31, kind === 'mad' && !left ? 1.600 : 2.200)}
      {kind === 'tired' && <>{p(`M${x - 5.300} 30c1-7 9.600-7 10.600 0z`, SKIN[skin]![1])}{line(`M${x - 5} 30h10`, INK, 1.500)}</>}
    </>;
  }
  // Dark skin gets a rim of white, so that dots still show in a small list.
  const rim = skin > 2 && <ellipse cx={x} cy="31" rx="3.400" ry="3.300" fill={WHITE} />;
  return <>
    {rim}{dot(x, 31.200, 2.300)}
    {kind === 'lid' && <>{p(`M${x - 4} 30.800v-3.500h8v3.500z`, SKIN[skin]![0])}{line(`M${x - 3.500} 30.300h7`, INK, 1.700)}</>}
  </>;
};

export type Eyes = 'dot' | 'lid' | 'happy' | 'shut' | 'wide' | 'side' | 'tired' | 'mad' | 'wink';

const BROWS = {
  flat: 'M22 25.500h7M35 25.500h7',
  soft: 'M22 26q3.500-3 7-1M35 25q3.500-2 7 1',
  up: 'M22 24q3.500-4.500 7-1M35 23q3.500-3.500 7 1',
  angry: 'M22 23.500l7.500 3.500M42 23.500L34.500 27',
  sad: 'M22 26.500l7-3.500M42 26.500L35 23',
  one: 'M22 26.500h7M35 23q3.500-4.500 8-1',
};
export type Brows = keyof typeof BROWS;

const MOUTHS = {
  smile: () => line('M26.500 40q5.500 5.500 11 0'),
  small: () => line('M29 41q3 2.500 6 0'),
  grin: () => <>{p('M24.500 39h15c-1 10-14 10-15 0z', INK)}{p('M26 39.500h12l-1 3H27z', WHITE)}</>,
  gap: () => <>{p('M24.500 39h15c-1 10-14 10-15 0z', INK)}{p('M26 39.500h4.500v3H27zM33.500 39.500H38l-1 3h-3.500z', WHITE)}</>,
  laugh: () => <>{p('M25 39h14c0 11-14 11-14 0z', INK)}{p('M28 45.500c2-2.500 6-2.500 8 0-2 2.500-6 2.500-8 0z', RED)}</>,
  o: () => <ellipse cx="32" cy="42" rx="3.200" ry="3.800" fill={INK} />,
  yell: () => <>{p('M26 45c-1-10 13-10 12 0-3 2-9 2-12 0z', INK)}{p('M28 39h8v2h-8z', WHITE)}</>,
  flat: () => line('M27.500 42h9'),
  smirk: () => line('M27 42.500q7 1.500 11-4'),
  frown: () => line('M26.500 44q5.500-6 11 0'),
  wavy: () => line('M25 43q2.500-4 5 -1t5-.500q2-2 4 0', INK, 1.800),
  grit: () => <><rect x="24.500" y="39" width="15" height="7" rx="3" fill={INK} /><rect x="26" y="40.500" width="12" height="4" rx="1.500" fill={WHITE} />{line('M30 40.500v4M34 40.500v4', INK, .8)}</>,
  tongue: () => <>{line('M26 40q6 4 12 0')}{p('M31 42h6c1 7-7 7-6 0z', '#e0606e')}</>,
  pout: () => p('M28 42q2-3 4-1 2-2 4 1-4 5-8 0z', RED),
  lips: () => <>{p('M25 40q4-2 7 0 3-2 7 0-3 8-7 7-4 1-7-7z', RED)}{line('M26 40.500q6 2 12 0', WHITE, 1.200)}</>,
};
export type Mouth = keyof typeof MOUTHS;

const BEARDS = {
  full: (c) => p('M17 31c3 9 8 4 15 4s12 5 15-4c3 16-4 24-15 24S14 47 17 31z', c),
  trim: (c) => p('M17.500 33c3 7 7 3 14.500 3s11.500 4 14.500-3c0 11-6 17-14.500 17S17.500 44 17.500 33z', c),
  long: (c) => p('M17 31c3 9 8 4 15 4s12 5 15-4c2 14 0 20-5 23l-2 8-4-3-4 6-4-6-4 3-2-8c-5-3-7-9-5-23z', c),
  goatee: (c) => p('M26 45c3-2 9-2 12 0 0 8-12 8-12 0z', c),
  stubble: () => p('M19 37c4 5 8 1 13 1s9 4 13-1c-1 8-6 11.500-13 11.500S20 45 19 37z', '#3a2a3030'),
  tash: (c) => p('M32 36c3-3 9-1 11 4-4 1-8 0-11-2-3 2-7 3-11 2 2-5 8-7 11-4z', c),
  bar: (c) => <>{p('M32 36c3-2 6-1 8 1 3 1 5 0 6-3 1 7-5 9-9 7l-5-2-5 2c-4 2-10 0-9-7 1 3 3 4 6 3 2-2 5-3 8-1z', c)}</>,
} satisfies Record<string, (c: string) => ComponentChildren>;

/** A mouth sits over a beard, so a beard that covers it leaves a patch of skin. */
const COVERS_MOUTH: string[] = ['full', 'trim', 'long'];

const rings = (r: number, c: string, y = 31) => <>
  <circle cx="25" cy={y} r={r} fill="#fff2" stroke={c} stroke-width="1.800" />
  <circle cx="39" cy={y} r={r} fill="#fff2" stroke={c} stroke-width="1.800" />
  {line(`M${25 + r} ${y - 1}q${7 - r}-2 ${14 - 2 * r} 0M${25 - r} ${y}l-3-1M${39 + r} ${y}l3-1`, c, 1.600)}
</>;
const GLASSES = {
  round: () => rings(5.500, INK),
  wire: () => rings(5, '#8a6a2c'),
  big: () => rings(7, '#2e6f8e', 31.500),
  square: () => <>{[19.500, 34].map((x) => <rect x={x} y="27" width="10.500" height="8.500" rx="2" fill="#fff2" stroke={INK} stroke-width="1.800" />)}{line('M30 30h4M19.500 30l-3-1M44.500 30l3-1', INK, 1.600)}</>,
  half: () => <>{line('M19.500 34h11c0 7-11 7-11 0zM33.500 34h11c0 7-11 7-11 0zM30.500 34.500h3M19.500 34l-3-4M44.500 34l3-4', '#d3a136', 1.500)}</>,
  shades: () => <>{p('M18.500 27.500h12.500c0 11-12 11-12.500 0zM33 27.500h12.500c-.500 11-12.500 11-12.500 0z', INK)}{line('M29 28.500h6M18.500 28.500l-2-1M45.500 28.500l2-1', INK, 1.800)}{line('M22 30l3-1M36.500 30l3-1', '#ffffffa0', 1.500)}</>,
  crooked: () => <g transform="rotate(-11 32 31)">{rings(6, INK)}{line('M36 27l6 8', WHITE, 1)}</g>,
} satisfies Record<string, () => ComponentChildren>;

const HATS = {
  cap: (c) => <>{p('M17 24c0-10 7-15 15-15s15 5 15 15z', c)}{p('M15 22.500h27c8 0 13 3 14 6-7-2-14-2-20-1.500H17c-2 0-3-4.500-2-4.500z', c)}{p('M17 22.500h30v2.500H17z', '#0004')}</>,
  beanie: (c) => <>{p('M16 26C14 12 22 6 32 6s18 6 16 20z', c)}<rect x="15" y="20" width="34" height="7.500" rx="3.500" fill={c} />{line('M20 21.500v4M26 21.500v4M32 21.500v4M38 21.500v4M44 21.500v4', '#0004', 1.500)}</>,
  bobble: (c) => <>{dot(32, 7, 5.500, WHITE)}{p('M16 25c0-10 7-15.500 16-15.500S48 15 48 25z', c)}<rect x="15" y="20" width="34" height="7" rx="3.500" fill={WHITE} /></>,
  flat: (c) => <>{p('M13 23c1-10 11-14 21-13s18 5 17 13c-6-3-10-2-19-2s-12-1-19 2z', c)}{line('M22 13l-2 7M33 11v9M43 13l2 7M17 17h30', '#fff4', 1)}{dot(33, 10.500, 1.800, c)}{p('M13 22.500c8-3 28-3 38 0l1 2.500c-12-2-28-2-40 0z', '#0004')}</>,
  beret: (c) => <>{p('M13 20c0-8 12-14 24-12 11 2 17 9 13 13-6 4-30 4-34 2s-3-1-3-3z', c)}{line('M34 8l2-4', c, 3)}</>,
  sun: (c) => <>{p('M19 21c0-9 5-13 13-13s13 4 13 13z', c)}<ellipse cx="32" cy="21" rx="24" ry="4.500" fill={c} />{line('M20 17.500h24', RED, 3)}</>,
  chef: () => <>{balls([22, 10, 8, 32, 7, 9, 42, 10, 8], WHITE)}<rect x="19" y="10" width="26" height="12" fill={WHITE} /><rect x="18" y="19" width="28" height="6" rx="2" fill={WHITE} />{line('M26 12v8M32 11v9M38 12v8', '#0001', 2)}</>,
  hard: (c) => <>{p('M17 23c0-10 7-16 15-16s15 6 15 16z', c)}<rect x="12" y="21" width="40" height="5" rx="2.500" fill={c} /><rect x="29" y="6" width="6" height="15" rx="2.500" fill={c} />{line('M29.500 9v11M34.500 9v11M13 24.500h38', '#0003', 1.200)}</>,
  scarf: (c) => <>{p('M14 36C9 15 20 7 32 7s23 8 18 29c-1-8-3-13-6-16-6-4-18-4-24 0-3 3-5 8-6 16z', c)}{p('M15 30c-1 9 3 16 14 19l-3 5c-9-4-14-13-11-24zM49 30c1 9-3 16-14 19l3 5c9-4 14-13 11-24z', c)}{dot(32, 51, 3.500, c)}{balls([24, 12, 1.600, 36, 10.500, 1.600, 44, 17, 1.600, 17, 21, 1.600, 30, 15, 1.600], WHITE)}</>,
  phones: (c) => <>{line('M14 32c-2-30 38-30 36 0', c, 4)}<rect x="9" y="27" width="10" height="15" rx="5" fill={c} /><rect x="45" y="27" width="10" height="15" rx="5" fill={c} />{line('M16 31v7M48 31v7', '#fff5', 2)}</>,
  band: (c) => line('M17.500 23q14.500-7 29 0', c, 4),
  bow: (c) => <>{p('M40 13l-9-6c-2 2-2 10 0 12zM40 13l9-6c2 2 2 10 0 12z', c)}{dot(40, 13, 3, c)}{dot(40, 13, 1.200, '#0005')}</>,
  flower: (c) => <>{balls([46, 14, 3.600, 50.500, 17.500, 3.600, 49, 23, 3.600, 43, 23, 3.600, 41.500, 17.500, 3.600], c)}{dot(46, 19, 3, COLOURS.yellow)}</>,
  crown: () => <>{p('M20 18l-2-13 8 6 6-9 6 9 8-6-2 13z', COLOURS.yellow)}{dot(32, 13, 2.200, RED)}</>,
  hood: (c) => <>{p('M32 4C15 4 8 19 11 38c1 8 5 12 10 14-6-10-7-33 11-33s17 23 11 33c5-2 9-6 10-14C56 19 49 4 32 4z', c)}{line('M21 51c-6-10-7-32 11-32s17 22 11 32', '#0003', 2.500)}</>,
  /** Kitchen foil, scrunched into a helmet. */
  foil: () => <>{line('M17 26q1 19 15 22 14-3 15-22', SILVER_DARK, 1.600)}{line('M42 12l7-9', SILVER, 1.800)}{line('M46 5.500l5 3.500M44 8.500l5 3.500', SILVER, 1.500)}{dot(50, 3.500, 3, COLOURS.red)}{p('M12 35l-1-13 6-10 9-6 12 1 10 7 5 11-2 10-5 3-2-11-6-6-11 1-9-2-3 7 1 10z', SILVER)}{p('M17 12l7 5-10 5zM26 6l5 10 7-9zM38 7l4 11 6-4zM48 14l-3 10 8 1zM12 29l5-3-1 11z', SILVER_DARK)}{p('M23 9l5 5-9 1zM42 16l5 6-8-2zM49 29l3 4-5 1z', WHITE)}{p('M14 23q18-9 36 0l-1 4q-17-7-34 0z', '#e8eef2')}{balls([19, 23.500, 1, 32, 20.500, 1, 45, 23.500, 1], SILVER_DARK)}</>,
} satisfies Record<string, (c: string) => ComponentChildren>;
const LIFT: Partial<Record<keyof typeof HATS, number>> = { cap: -3.5, beanie: -4, bobble: -2, flat: -1.5, sun: -1.5, hard: -4, beret: -1 };

const PROPS = {
  freckles: () => <>{balls([21, 36, .9, 23.500, 37.800, .9, 21.500, 39.500, .9, 43, 36, .9, 40.500, 37.800, .9, 42.500, 39.500, .9], '#a3502f99')}</>,
  blush: () => <>{balls([21.500, 37.500, 3.200, 42.500, 37.500, 3.200], '#e2585f55')}</>,
  lines: () => line('M20 36l2 2M44 36l-2 2M27 18.500h10', '#7a3b2a66', 1.200),
  studs: () => <>{dot(16.500, 36.500, 1.800, COLOURS.yellow)}{dot(47.500, 36.500, 1.800, COLOURS.yellow)}</>,
  hoops: () => <>{[16.500, 47.500].map((x) => <circle cx={x} cy="39" r="3" fill="none" stroke={COLOURS.yellow} stroke-width="1.600" />)}</>,
  necklace: () => <>{balls([25.500, 52, 1.700, 28.500, 54.500, 1.700, 32, 55.500, 1.700, 35.500, 54.500, 1.700, 38.500, 52, 1.700], WHITE)}</>,
  bowtie: () => <>{p('M32 52l-8-4v9zM32 52l8-4v9z', RED)}{dot(32, 52.500, 2.200, RED)}</>,
  tie: () => <>{p('M29.500 50h5l-1.500 4 2 8-3 2-3-2 2-8z', RED)}</>,
  star: () => p('M32 7l1.800 4 4.200.600-3 3 .7 4.200-3.700-2-3.700 2 .7-4.200-3-3 4.200-.600z', COLOURS.mustard),
  plaster: () => <g transform="rotate(-30 43 36.500)"><rect x="39" y="34.500" width="9" height="4.200" rx="2.100" fill="#f7e3bc" />{balls([42.500, 36.600, .6, 44.500, 36.600, .6], '#b98e62')}</g>,
  book: () => <g transform="rotate(-9 48 56)"><rect x="37" y="45" width="21" height="24" rx="2" fill="#a83a3a" /><rect x="37" y="45" width="4.500" height="24" rx="2" fill="#7f2929" /><rect x="45" y="50" width="9" height="2.400" rx="1.200" fill={COLOURS.cream} /><rect x="45" y="54" width="6" height="2" rx="1" fill={COLOURS.cream} /><path d="M52 45h3.500v7l-1.750-1.600L52 52z" fill={COLOURS.mustard} /></g>,
  cup: () => <>{line('M58 52c5 0 5 7 0 7', WHITE, 2.200)}{p('M45 49h14l-2 15H47z', WHITE)}{p('M45.700 54h12.600l-.7 5.500H46.400z', COLOURS.tan)}{line('M49 45q-2-2 0-4M54.500 45q-2-2 0-4', '#fff9', 1.600)}</>,
  lanyard: () => <>{line('M24 49l8 9 8-9', COLOURS.orange, 2.500)}<rect x="26" y="55" width="12" height="9" rx="1.500" fill={WHITE} /><rect x="28" y="57" width="3.500" height="4.500" fill={COLOURS.sky} />{line('M33.500 58h3M33.500 61h3', INK, 1)}</>,
  camera: () => <>{line('M15 51l22 11', COLOURS.tan, 3.200)}<rect x="34" y="52" width="17" height="12" rx="2.500" fill="#3f4a32" /><circle cx="42.500" cy="58" r="4" fill={INK} stroke={SILVER} stroke-width="1.400" />{dot(48.500, 55, 1.300, '#ff5a4a')}</>,
  tape: () => <><g transform="rotate(-24 27 15)"><rect x="19" y="12.500" width="15" height="5.500" fill={SILVER} />{line('M22 12.500v5.500M31 12.500v5.500', SILVER_DARK, .8)}</g><g transform="rotate(48 41 18)"><rect x="35" y="16" width="12" height="5" fill={SILVER} /></g></>,
  aerial: () => <>{line('M52 29l6-25', SILVER, 2)}{dot(58.200, 4.500, 2.600, COLOURS.red)}{line('M50 7q-3 3 0 8M46 4q-6 7 0 14', WHITE, 1.500)}</>,
  plans: () => <g transform="rotate(-32 46 56)"><rect x="34" y="50" width="27" height="6" rx="1" fill="#bfe0f5" /><rect x="34" y="56.500" width="27" height="6" rx="1" fill="#7fb6dc" />{balls([34, 53, 3, 34, 59.500, 3], WHITE)}{balls([34, 53, 1, 34, 59.500, 1], '#3567a8')}<rect x="42" y="49" width="7" height="14.500" rx="3.500" fill="#bb7c52" />{line('M43 53.500h4M43 57h4M43 60.500h4', '#dba074', 1.400)}</g>,
  /** The collar of a coat, turned up round the jaw. */
  collar: () => <>{p('M12 64l2-26c6 8 11 13 18 16 7-3 12-8 18-16l2 26z', '#c69c6d')}{p('M14 38l18 16-10 4-2-5-5 1zM50 38L32 54l10 4 2-5 5 1z', '#dcb887')}{line('M32 54v10', '#8d6b45', 1.500)}{balls([28.500, 60, 1.400, 35.500, 60, 1.400], INK)}</>,
  stamp: () => <>{line('M42 58h9', RED, 2)}<rect x="39" y="55" width="15" height="7" rx="1" fill="none" stroke={RED} stroke-width="1.600" /></>,
} satisfies Record<string, () => ComponentChildren>;

export interface Mood { eyes?: Eyes; brows: Brows; mouth: Mouth }
export interface Look extends Mood {
  eyes: Eyes;
  skin: 0 | 1 | 2 | 3 | 4 | 5;
  head?: keyof typeof HEADS;
  hair: [keyof typeof HAIR, Colour?];
  /** Clothes, their colour, and the colour of the shirt or trim. */
  top: [keyof typeof TOPS, Colour, Colour?];
  beard?: [keyof typeof BEARDS, Colour?];
  glasses?: keyof typeof GLASSES;
  hat?: [keyof typeof HATS, Colour?];
  props?: (keyof typeof PROPS)[];
  /** The face it makes when you beat it. */
  lose?: Mood;
}

export function Face({ look, tile, lost }: { look: Look; tile: string; lost?: boolean }) {
  const mood = lost && look.lose ? look.lose : look;
  const eyes = mood.eyes ?? look.eyes;
  const [skin, shade] = SKIN[look.skin];
  const colour = (c: Colour = 'brown') => COLOURS[c];
  const hairColour = colour(look.hair[1]);
  const [hairBehind, hairFront] = HAIR[look.hair[0]](hairColour);
  const [top, cloth, second = 'cream'] = look.top;
  const beard = look.beard;
  return (
    <svg class="avatar" viewBox="0 0 64 64" aria-hidden="true">
      <rect width="64" height="64" fill={tile} />
      {hairBehind}
      {p(SHOULDERS, colour(cloth))}
      <rect x="25.500" y="38" width="13" height="15" rx="6" fill={shade} />
      {TOPS[top](colour(cloth), colour(second))}
      {balls([17.500, 32, 4, 46.500, 32, 4], skin)}
      {p(HEADS[look.head ?? 'oval'], skin)}
      {beard && BEARDS[beard[0]](colour(beard[1] ?? look.hair[1]))}
      {beard && COVERS_MOUTH.includes(beard[0]) && <ellipse cx="32" cy="42" rx="9" ry="5" fill={skin} />}
      {eyes === 'wink' ? <>{eye(25.500, 'dot', look.skin)}{eye(38.500, 'happy', look.skin)}</> : <>{eye(25.500, eyes, look.skin)}{eye(38.500, eyes, look.skin)}</>}
      {line('M31 35.500q1 1.500 3 .500', shade, 1.600)}
      {MOUTHS[mood.mouth]()}
      {hairFront}
      {look.glasses && GLASSES[look.glasses]()}
      {line(BROWS[mood.brows], look.glasses === 'shades' || look.skin > 3 ? INK : hairColour === COLOURS.white || hairColour === COLOURS.blond ? '#8a6a45' : INK, 2.300)}
      {/* Some hats are lifted, so that the eyebrows are never lost under a brim. */}
      {look.hat && <g transform={`translate(0 ${LIFT[look.hat[0]] ?? 0})`}>{HATS[look.hat[0]](colour(look.hat[1]))}</g>}
      {look.props?.map((k) => PROPS[k]())}
    </svg>
  );
}

export const faceOf = (id: string): Look | undefined => (Object.hasOwn(FACES, id) ? FACES[id] : undefined);
