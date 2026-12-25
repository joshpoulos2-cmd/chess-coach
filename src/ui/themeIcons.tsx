import type { ComponentChildren } from 'preact';

/** Our own small drawings, one per pattern, on a 24 by 24 grid. Filled shapes in currentColor. */

const pawn = 'M12 3a3.6 3.6 0 0 1 2.2 6.5L16 10.5v1.8h-2c.3 3 1.400 4.700 3 6.200h-10c1.6-1.5 2.700-3.200 3-6.200H8v-1.800l1.800-1A3.600 3.600 0 0 1 12 3zM6 19.500h12V22H6z';
const rook = 'M6 3h3v2.500h1.500V3h3v2.500H15V3h3v6l-2 1.500.7 8H7.300l.7-8L6 9zM5.500 19.500h13V22h-13z';
const knight = 'M9.500 2.500l2 2.300c4.5.4 7 3.700 7 8.200 0 2.2-.6 3.800-1 5.500H8c0-2.500 1.500-3.800 3.200-5.300.6-.5.8-1.2.8-2L8.500 13.500 5 12.500l-.5-2.800 4-4.900zM6.500 19.500h12.500V22H6.500z';
const bishop = 'M12 2a1.700 1.700 0 0 1 1 3.1c2.500 1.700 4 4 4 6.400 0 1.7-.8 3-2 3.800l.8 3.200H8.200l.8-3.200c-1.2-.8-2-2.100-2-3.800 0-2.400 1.500-4.700 4-6.400A1.700 1.700 0 0 1 12 2zm-.7 6v2H9.500v1.600h1.800v2.200h1.600v-2.200h1.800V10h-1.800V8zM6.500 19.500h11V22h-11z';
const queen = 'M3.500 7l4 4L9 4.500l3 6 3-6 1.500 6.500 4-4-2.500 11.500H6zM6 19.500h12V22H6z';
const king = 'M11 2h2v2h2v2h-2v2.200c.8-.8 1.900-1.200 3-1.200 2.500 0 4.5 1.900 4.5 4.400 0 2.6-2.2 4.600-3 7.100h-11c-.8-2.500-3-4.500-3-7.100C3.500 8.900 5.500 7 8 7c1.100 0 2.200.4 3 1.200V6H9V4h2zM6.500 19.500h11V22h-11z';

const Piece = ({ d, x = 0, y = 0, s = 1 }: { d: string; x?: number; y?: number; s?: number }) =>
  <path d={d} transform={`translate(${x} ${y}) scale(${s})`} fill-rule="evenodd" />;

const Line = ({ d, w = 2.4, dash }: { d: string; w?: number; dash?: string }) =>
  <path d={d} fill="none" stroke="currentColor" stroke-width={w} stroke-linecap="round" stroke-linejoin="round" stroke-dasharray={dash} />;

const mate = (n: number) => (
  <>
    <Piece d={king} x={-1} y={1} s={0.9} />
    <text x="19.500" y="9.500" font-size="11.500" font-weight="900" text-anchor="middle">{n}</text>
  </>
);
const flag = <Line d="M16.500 12V3h5.500l-1.500 2.500L22 8h-5.500" w={1.8} />;
const ending = (d: string) => <><Piece d={d} x={-2} y={1.5} s={0.9} />{flag}</>;

const ART: Record<string, ComponentChildren> = {
  mateIn1: mate(1),
  mateIn2: mate(2),
  mateIn3: mate(3),
  hangingPiece: <><Line d="M12 1.500v4" w={1.8} /><g transform="rotate(18 12 6)"><Piece d={pawn} x={1.8} y={3.4} s={0.85} /></g></>,
  fork: <><Line d="M12 22v-7L5.500 8.500V5M12 15l6.500-6.500V5" w={3} /><path d="M5.500 1L10 7H1zM18.500 1L23 7h-9z" /></>,
  pin: <path d="M8 2h8v2.500h-1.500l.5 5.500 3 2.800V15h-4.800v5L12 23l-1.200-3v-5H6v-2.200L9 10l.5-5.500H8z" />,
  backRankMate: (
    <>
      {[-0.5, 6.5, 13.5].map((x) => <Piece key={x} d={pawn} x={x} y={0} s={0.5} />)}
      <Line d="M3 18h15" w={3} /><path d="M16 13l7 5-7 5z" />
    </>
  ),
  skewer: <><Line d="M2 22l18-18" w={2.2} /><path d="M22.5 1.500L21 9l-6-6z" /><circle cx="7.500" cy="16.500" r="4" /><circle cx="14.500" cy="9.500" r="3.200" /></>,
  discoveredAttack: <><rect x="7" y="1.500" width="8" height="8" rx="2" /><Line d="M11 12v2.500" w={1.8} /><Line d="M2 18.500h15" w={3} /><path d="M15.500 13.500l7.500 5-7.500 5z" /></>,
  trappedPiece: <><circle cx="12" cy="13" r="4" /><Line d="M4 22V9c0-4.500 3.500-7 8-7s8 2.500 8 7v13M2.500 22h19M9 3v4M15 3v4M7.500 9v13M16.500 9v13" w={1.8} /></>,
  capturingDefender: <path fill-rule="evenodd" d="M12 1.500l8.500 3v6.500c0 5.500-3.500 9.500-8.500 11.500-5-2-8.500-6-8.500-11.500V4.500zM9.200 7L7.500 8.700l2.800 2.800-2.800 2.800L9.2 16l2.8-2.800 2.8 2.8 1.700-1.700-2.800-2.800 2.800-2.800L14.800 7 12 9.800z" />,
  deflection: <><Line d="M3 21L14 11M14 11L7 5" w={3} /><path d="M3 2l8.500 1.500L5 10z" /><Line d="M19 3v17" w={3.4} /></>,
  attraction: <><path d="M4 3h5v9a3 3 0 0 0 6 0V3h5v9a8 8 0 0 1-16 0z" /><path fill="var(--tile-edge, #000)" d="M4 6.500h5V8H4zM15 6.500h5V8h-5z" /><Line d="M6.500 22.500l1-1.500M17.500 22.500l-1-1.500M12 22.800v-.8" w={1.8} /></>,
  kingsideAttack: <><Line d="M4 3l13 13M20 3L7 16" w={3} /><Line d="M13.500 19.500l6-6M10.500 19.500l-6-6M17 17l3.500 3.500M7 17l-3.500 3.500" w={2.6} /></>,
  exposedKing: <><Piece d={king} x={-3} y={1} s={0.95} /><path d="M19 1h3.800l-.8 9h-2.200zM19.400 12h3v3h-3z" /></>,
  doubleCheck: <><Line d="M7 4v10M2 9h10M17 10v10M12 15h10" w={3.4} /></>,
  promotion: <><Piece d={queen} x={3.6} y={-0.6} s={0.7} /><path d="M12 16l6 5h-3.500v2.500h-5V21H6z" /></>,
  advancedPawn: <><Piece d={pawn} x={-3} y={1} s={0.95} /><Line d="M16 9l3.500-4L23 9M16 15.500l3.500-4 3.500 4" /></>,
  pawnEndgame: ending(pawn),
  rookEndgame: ending(rook),
  queenEndgame: ending(queen),
  bishopEndgame: ending(bishop),
  knightEndgame: ending(knight),
  endgame: <><path d="M5 2h2.400v20H5z" /><path d="M7.400 3H20l-3 4.500 3 4.500H7.400z" /></>,
  sacrifice: <path d="M12.500 1c1 5 7 7.500 7 13.5a7.500 7.500 0 0 1-15 0c0-3.5 2-5 2.500-7.5 2 1 2.800 2.700 2.800 4C12 8.500 13.5 5 12.500 1zM12 14c-.5 2.500-2.800 2.800-2.800 5a2.800 2.800 0 0 0 5.600 0c0-2.200-2.300-2.500-2.8-5z" fill-rule="evenodd" />,
  intermezzo: <path d="M14 1L4 13.500h6L8.500 23 20 9.500h-6.500z" />,
  defensiveMove: <path d="M12 1.500l8.500 3v6.500c0 5.500-3.500 9.500-8.500 11.500-5-2-8.500-6-8.500-11.500V4.500z" />,
  smotheredMate: <><Piece d={knight} x={4} y={3.6} s={0.68} /><Line d="M2 7V2h5M17 2h5v5M22 17v5h-5M7 22H2v-5" w={2.6} /></>,
  quietMove: <path d="M13 2a10 10 0 1 0 9 13.500A8 8 0 0 1 13 2z" />,
  clearance: <><rect x="9.500" y="3" width="5" height="18" rx="1.500" opacity="0.55" /><Line d="M7 12H2M5 8l-4 4 4 4M17 12h5M19 8l4 4-4 4" /></>,
  interference: <><Line d="M1.500 12h5M17.500 12h5" w={3} /><rect x="8" y="4" width="8" height="16" rx="2" /></>,
  xRayAttack: <><Line d="M1 12h5M9 12h6" w={2.6} dash="3 3" /><rect x="7" y="5" width="9" height="14" rx="2" fill="none" stroke="currentColor" stroke-width="2" /><path d="M16.500 7l7 5-7 5z" /></>,
  zugzwang: <><path d="M5 1.500h14v3h-1.5c0 4-2 5.5-3.8 7.500 1.8 2 3.8 3.500 3.8 7.500H19v3H5v-3h1.500c0-4 2-5.500 3.800-7.500-1.800-2-3.8-3.500-3.800-7.5H5zM9 5c.3 2 1.8 3.3 3 4.800C13.2 8.300 14.700 7 15 5zm3 10c-1.4 1.700-3 2.800-3 4.5h6c0-1.700-1.6-2.800-3-4.500z" fill-rule="evenodd" /></>,
  middlegame: <><Piece d={knight} x={-2} y={2} s={0.85} /><Piece d={pawn} x={11} y={8} s={0.62} /></>,
  opening: <path d="M2 4c4 0 7 .5 9.300 2.500V21C9 19.300 6 19 2 19zm20 0c-4 0-7 .5-9.300 2.500V21c2.3-1.700 5.300-2 9.300-2z" />,
};

export function ThemeIcon({ theme, size = 28 }: { theme: string; size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" data-theme-icon={theme}>
      {ART[theme] ?? <Piece d={pawn} />}
    </svg>
  );
}
export const hasThemeIcon = (theme: string) => theme in ART;

/** The puzzle piece in the header, with a lower edge like the tiles. */
export function PuzzleBadge({ size = 28 }: { size?: number }) {
  const d = 'M5 6h5c-1.5-4 5.500-4 4 0h5v5c4-1.500 4 5.500 0 4v5H5v-5c4 1.5 4-5.500 0-4z';
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true">
      <path d={d} fill="#a94713" transform="translate(0 2)" />
      <path d={d} fill="#f97a2c" />
      <path d="M6 7h5" stroke="#ffb27d" stroke-width="1.400" stroke-linecap="round" />
    </svg>
  );
}

export const StatsIcon = () => (
  <svg width="24" height="24" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
    <rect x="3" y="12" width="4.500" height="9" rx="1" /><rect x="9.750" y="3" width="4.500" height="18" rx="1" /><rect x="16.500" y="8" width="4.500" height="13" rx="1" />
  </svg>
);
export const ListIcon = () => (
  <svg width="24" height="24" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
    {[4, 10.5, 17].map((y) => <g key={y}><rect x="3" y={y} width="3.500" height="3.500" rx="1" /><rect x="9" y={y} width="12" height="3.500" rx="1" /></g>)}
  </svg>
);
