import type { Profile } from './types';

/** The order patterns are met on the puzzle path, most useful to a 1000-rated player first. */
export const PATH_THEMES = [
  'mateIn1', 'hangingPiece', 'fork', 'pin', 'backRankMate', 'mateIn2', 'skewer', 'discoveredAttack', 'trappedPiece',
  'capturingDefender', 'deflection', 'attraction', 'kingsideAttack', 'exposedKing', 'doubleCheck', 'promotion',
  'advancedPawn', 'pawnEndgame', 'sacrifice', 'intermezzo', 'defensiveMove', 'rookEndgame', 'smotheredMate',
  'quietMove', 'clearance', 'mateIn3', 'interference', 'xRayAttack', 'queenEndgame', 'zugzwang',
];

export interface PathLevel { level: number; theme: string; into: number; need: number }

/** Points needed to pass a level: about six clean solves at first, twelve later. */
export const needFor = (level: number) => Math.min(120, 60 + (level - 1) * 3);

/** Points never go down. The puzzle Elo is separate and is the honest measure. */
export function pathLevel(p: Profile): PathLevel {
  let into = p.pathPoints ?? 0;
  let level = 1;
  while (into >= needFor(level)) into -= needFor(level++);
  return { level, theme: PATH_THEMES[(level - 1) % PATH_THEMES.length]!, into, need: needFor(level) };
}

/** Clean solves earn 10, plus up to 5 for a run without a miss. Solving after a miss or a hint still earns 3. */
export const pointsFor = (r: { clean: boolean; solved: boolean; run: number }) =>
  !r.solved ? 0 : r.clean ? 10 + Math.min(5, Math.max(0, r.run - 1)) : 3;
