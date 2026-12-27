import { Face, faceOf } from './Face';

/**
 * Each opponent's picture, on a tile colour taken from its id. Bots have a drawn face (Face.tsx);
 * the coach, the practice bot and anyone unknown get a background pattern and a piece outline.
 */
const SHAPES = [
  'M22 9a6 6 0 0 1 3.5 10.9L29 33H15l3.5-13.1A6 6 0 0 1 22 9zM12 35h20v4H12z',
  'M15 33l2-9-6 1-1-5 9-10 2-4 3 4c7 3 9 10 7 23zM12 35h22v4H12z',
  'M22 7l3 4c6 5 6 12 1 16l3 6H15l3-6c-5-4-5-11 1-16zM12 35h20v4H12z',
  'M12 10h5v4h3v-4h4v4h3v-4h5v9l-4 3 1 11H16l1-11-5-3zM11 35h22v4H11z',
  'M9 13l7 7 6-12 6 12 7-7-5 20H14zM12 35h20v4H12z',
  'M20 6h4v4h4v4h-4v4c10-2 12 8 6 15H14c-6-7-4-17 6-15v-4h-4v-4h4zM12 35h20v4H12z',
];
const PATTERNS = [
  'M-4 34L34 -4M10 48L48 10',
  'M0 0h11v11H0zM22 0h11v11H22zM11 11h11v11H11zM33 11h11v11H33zM0 22h11v11H0zM22 22h11v11H22zM11 33h11v11H11zM33 33h11v11H33z',
  'M22 4a18 18 0 1 1-0.1 0M22 13a9 9 0 1 1-0.1 0',
  'M0 11h44M0 22h44M0 33h44',
  'M22 0L44 22 22 44 0 22z',
];

function hash(id: string) {
  let h = 2166136261;
  for (const c of id) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
  return h >>> 0;
}

export function Avatar({ id, lost }: { id: string; /** You beat it: the face it pulls then. */ lost?: boolean }) {
  const h = hash(id);
  const hue = h % 360;
  const look = faceOf(id);
  if (look) return <Face look={look} tile={`hsl(${hue} 38% 38%)`} lost={lost} />;
  const pattern = (h >>> 9) % PATTERNS.length;
  return (
    <svg class="avatar" viewBox="0 0 44 44" aria-hidden="true">
      <rect width="44" height="44" fill={`hsl(${hue} 38% 38%)`} />
      <path d={PATTERNS[pattern]} fill={pattern === 1 ? `hsl(${hue} 38% 46%)` : 'none'} stroke={pattern === 1 ? 'none' : `hsl(${hue} 38% 50%)`} stroke-width="4" />
      <path d={SHAPES[(h >>> 17) % SHAPES.length]} fill={`hsl(${hue} 30% 92%)`} />
    </svg>
  );
}
