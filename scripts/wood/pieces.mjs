/**
 * The wood pieces: flat diagram shapes with a heavy black outline, filled with pale or black wood.
 * Each shape is a list of parts on a 100 unit square; every part gets its own soft edge light.
 * The knight's outline starts from Colin M.L. Burnett's Classic knight (GPL); the rest are ours.
 */
export const SIZE = 256;

const circle = (x, y, r) => `M${x - r} ${y}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0Z`;

// Shared foot for king and queen: two bands and the hollow underside.
const foot = [
  'M23 63.5Q50 57.5 77 63.5L75.5 73.5Q50 67.5 24.5 73.5Z',
  'M24.5 73.5Q50 67.5 75.5 73.5L78.5 85Q50 76.5 21.5 85Z',
  { d: 'M21.5 85Q50 76.5 78.5 85Q50 94.5 21.5 85Z', shade: 0.24 },
];

const knightScale = (d) => ({ d, t: 'translate(-2.6 -6.4) scale(2.36)' });

export const SHAPES = {
  P: { parts: [
    'M41.5 54.5H58.5C59.5 63.5 63.5 66.5 68.5 70.5C75 75.7 77 81.5 77.3 89.5H22.7C23 81.5 25 75.7 31.5 70.5C36.5 66.5 40.5 63.5 41.5 54.5Z',
    circle(50, 31.4, 14.6),
    'M41.8 45.6H58.2C64.6 45.6 67.6 49 68.3 53.2Q68.5 54.8 66.8 54.8H33.2Q31.5 54.8 31.7 53.2C32.4 49 35.4 45.6 41.8 45.6Z',
  ] },
  R: { parts: [
    'M34.8 40.5H65.2V63.3H34.8Z',
    'M25 33H75L65.2 40.5H34.8Z',
    'M24.6 17.3H35.4V23.6H44.7V17.3H55.3V23.6H64.6V17.3H75.4V33H24.6Z',
    'M34.8 63.3H65.2L72.6 70.8H27.4Z',
    'M27.4 70.8H72.6V80.3H27.4Z',
    'M20 80.3H80V89.7H20Z',
  ] },
  K: { parts: [
    'M50 60.3C50 51 44.5 39 41 34C37 29.3 31 28.6 26.5 28.9C16 29.6 9.4 37.7 9.4 47C9.4 55.5 15 62 23 64.2Q36 60.6 50 60.3Z',
    'M50 60.3C50 51 55.5 39 59 34C63 29.3 69 28.6 73.5 28.9C84 29.6 90.6 37.7 90.6 47C90.6 55.5 85 62 77 64.2Q64 60.6 50 60.3Z',
    'M50 52C47.5 45 43 38.8 43 32.8A7 7 0 0 1 57 32.8C57 38.8 52.5 45 50 52Z',
    ...foot,
  ], strokes: ['M50 25.4V11.5M43.8 17.4H56.2'], heavy: 3.2 },
  Q: { parts: [
    'M23 63.8L12.8 34.4L29.2 52.6L30.6 24.6L42 50L50 21L58 50L69.4 24.6L70.8 52.6L87.2 34.4L77 63.8Q50 57.6 23 63.8Z',
    circle(11.6, 30.2, 5.3), circle(30, 20, 5.3), circle(50, 16, 5.3), circle(70, 20, 5.3), circle(88.4, 30.2, 5.3),
    ...foot,
  ] },
  B: { parts: [
    'M50 80.5C44 87.6 32 84.6 20.5 88.6Q16.6 89.9 14.6 86.4C21 77.5 35 81.6 42 77.4H58C65 81.6 79 77.5 85.4 86.4Q83.4 89.9 79.5 88.6C68 84.6 56 87.6 50 80.5Z',
    'M50 21.6C62.5 30 71.4 40.6 71.4 51.4C71.4 57 68.6 60.6 65.4 63.2Q50 58.6 34.6 63.2C31.4 60.6 28.6 57 28.6 51.4C28.6 40.6 37.5 30 50 21.6Z',
    'M34.6 63.2Q50 58.6 65.4 63.2L64.4 69.8Q50 65.4 35.6 69.8Z',
    'M35.6 69.8Q50 65.4 64.4 69.8L67 77.6Q50 73.4 33 77.6Z',
    circle(50, 16.4, 5.4),
  ], strokes: ['M50 35.4V52M41.7 42.6H58.3'], heavy: 3 },
  N: { parts: [
    knightScale('M22 10c10.5 1 16.5 8 16 29.8H15c0-9 10-6.5 8-21l1-.8c.38 2.91-5.55 7.37-8 9-3 2-2.82 4.34-5 4-1.042-.94 1.41-3.04 0-3-1 0 .19 1.23-1 2-1 0-4.003 1-4-4 0-2 6-12 6-12s1.89-1.9 2-3.5c-.73-.994-.5-2-.5-3 1-1 3 2.5 3 2.5h2s.78-1.992 2.5-3c1 0 1 3 1 3Z'),
  ], strokes: ['M53.6 38.6C54.2 45 40.6 54.4 35.4 57.2', 'M58.6 21C74 26.6 79.4 42.4 79.6 78'], dots: [[20.4, 54.2, 1.5], [32.6, 31, 2.1]] },
};

const WOOD = {
  w: { top: '#fbf3ea', mid: '#f3e3d2', low: '#dcc9b8', dark: '#6b4a33', light: '#ffffff', shade: 0.5, glow: 0.95, grain: 0.13, ink: '#0b0a09', fine: '#0b0a09' },
  b: { top: '#6a6463', mid: '#443f3e', low: '#2a2726', dark: '#000000', light: '#d9d3d0', shade: 0.6, glow: 0.5, grain: 0.17, ink: '#050505', fine: '#050505' },
};
const LINE = 2;

export function pieceSvg(color, type) {
  const { parts, strokes = [], dots = [], heavy = LINE } = SHAPES[type], w = WOOD[color];
  const path = (p, attrs) => (typeof p === 'string' ? `<path d="${p}" ${attrs}/>` : `<path d="${p.d}"${p.t ? ` transform="${p.t}"` : ''} ${attrs}/>`);
  const flood = (name, colour, o) => `<feFlood flood-color="${colour}" flood-opacity="${o}"/><feComposite in2="${name}" operator="in"/>`;
  // Light on every part's upper left edge, shadow on its lower right.
  const edge = (name, d, blur) => `<feComponentTransfer in="SourceAlpha"><feFuncA type="table" tableValues="1 0"/></feComponentTransfer>
    <feGaussianBlur stdDeviation="${blur}"/><feOffset dx="${d}" dy="${d}"/><feComposite in2="SourceAlpha" operator="in" result="${name}"/>`;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${SIZE}" height="${SIZE}" viewBox="0 0 100 100">
  <defs>
    <linearGradient id="fill" x1=".1" y1="0" x2=".9" y2="1"><stop offset="0" stop-color="${w.top}"/><stop offset=".5" stop-color="${w.mid}"/><stop offset="1" stop-color="${w.low}"/></linearGradient>
    <filter id="part" x="-10%" y="-10%" width="120%" height="120%" color-interpolation-filters="sRGB">
      ${edge('lit', 2.2, 1.7)}${edge('dim', -3.4, 3.2)}
      <feMerge result="m"><feMergeNode in="SourceGraphic"/></feMerge>
      ${flood('dim', w.dark, w.shade)}<feBlend in2="m" mode="normal" result="m2"/>
      ${flood('lit', w.light, w.glow)}<feBlend in2="m2" mode="normal"/>
    </filter>
    <filter id="grain" x="0" y="0" width="100%" height="100%" color-interpolation-filters="sRGB">
      <feTurbulence type="fractalNoise" baseFrequency=".018 .42" numOctaves="3" seed="${type.charCodeAt(0)}"/>
      <feColorMatrix values="0 0 0 0 ${color === 'w' ? 0.38 : 0}  0 0 0 0 ${color === 'w' ? 0.24 : 0}  0 0 0 0 ${color === 'w' ? 0.14 : 0}  2.6 0 0 0 -.95"/>
    </filter>
    <filter id="shine" x="0" y="0" width="100%" height="100%" color-interpolation-filters="sRGB">
      <feTurbulence type="fractalNoise" baseFrequency=".024 .55" numOctaves="2" seed="${type.charCodeAt(0) + 40}"/>
      <feColorMatrix values="0 0 0 0 1  0 0 0 0 1  0 0 0 0 1  2.8 0 0 0 -1.15"/>
    </filter>
    <clipPath id="body">${parts.map((p) => path(p, '')).join('')}</clipPath>
  </defs>
  ${parts.map((p) => `<g filter="url(#part)">${path(p, 'fill="url(#fill)"')}</g>${p.shade ? path(p, `fill="${w.dark}" fill-opacity="${p.shade}"`) : ''}`).join('\n  ')}
  <g clip-path="url(#body)">
    <g transform="rotate(-14 50 50)"><rect x="-30" y="-30" width="160" height="160" filter="url(#grain)" opacity="${w.grain}"/><rect x="-30" y="-30" width="160" height="160" filter="url(#shine)" opacity="${color === 'w' ? 0.2 : 0.07}"/></g>
  </g>
  <g fill="none" stroke="${w.ink}" stroke-width="${LINE}" stroke-linejoin="round" stroke-linecap="round">
    ${parts.map((p) => (p.t ? `<path d="${p.d}" transform="${p.t}" vector-effect="non-scaling-stroke" stroke-width="${(LINE * SIZE) / 100}"/>` : path(p, ''))).join('')}
    ${strokes.map((d, i) => `<path d="${d}" stroke-width="${type === 'N' ? LINE * 0.9 : heavy}"${type === 'N' && i === 1 ? ' opacity=".55"' : ''}/>`).join('')}
  </g>
  ${dots.map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${w.ink}"/>`).join('')}
</svg>`;
}
