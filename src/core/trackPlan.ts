// Which track to work on next: what your games say, then your puzzles, then a balance.
import { focus } from './focus';
import { weakestThisWeek } from './stats';
import { currentIn, doneIn, findUnit, loadedTracks, trackName, type Placed, type Track } from './tracks';
import type { AppData, Profile } from './types';

const FROM_GAMES: Record<string, string> = {
  hung: 'tactics', capture: 'tactics', missedMate: 'tactics', fork: 'tactics', pin: 'tactics', skewer: 'tactics',
  allowedMate: 'attack', technique: 'endgames', convert: 'endgames', 'phase-endgame': 'endgames',
  'phase-middlegame': 'middlegame', time: 'calculation',
};

const THEMES: [string, string[]][] = [
  ['tactics', ['fork', 'pin', 'skewer', 'hangingPiece', 'discoveredAttack', 'doubleCheck', 'deflection', 'attraction', 'capturingDefender', 'trappedPiece', 'mateIn1', 'mateIn2', 'backRankMate', 'smotheredMate', 'interference', 'clearance', 'xRayAttack']],
  ['calculation', ['mateIn3', 'intermezzo', 'quietMove']],
  ['attack', ['kingsideAttack', 'exposedKing', 'sacrifice', 'defensiveMove']],
  ['endgames', ['endgame', 'pawnEndgame', 'rookEndgame', 'queenEndgame', 'bishopEndgame', 'knightEndgame', 'zugzwang', 'promotion', 'advancedPawn']],
  ['middlegame', ['middlegame']],
];

/** How much of your time each track gets when nothing points anywhere. */
const SHARE: Record<string, number> = { tactics: 3, endgames: 2, middlegame: 2, calculation: 1, strategy: 1, attack: 1 };

export type Pick = Placed & { track: Track; why: string };

const nextOf = (p: Profile, track: Track, why: string): Pick | null => {
  const at = currentIn(p, track);
  return at ? { ...at, track, why } : null;
};

export function nextTrackUnit(data: AppData, now = Date.now(), tracks = loadedTracks()): Pick | null {
  const named = (id: string | undefined, why: string) => {
    const track = tracks.find((t) => t.id === id);
    return track ? nextOf(data.profile, track, why) : null;
  };
  const found = tracks.length ? focus(data) : null;
  const weak = weakestThisWeek(data.log, now);
  const theme = weak && THEMES.find(([, list]) => list.includes(weak.theme))?.[0];
  return (found && named(FROM_GAMES[found.id], `From your games: ${found.title}`))
    || (theme ? named(theme, `Your puzzles say ${trackName(theme).toLowerCase()} needs work.`) : null)
    || [...tracks].sort((a, b) => doneIn(data.profile, a) / (SHARE[a.id] ?? 1) - doneIn(data.profile, b) / (SHARE[b.id] ?? 1))
      .reduce<Pick | null>((pick, track) => pick ?? nextOf(data.profile, track, `Next in ${track.name}.`), null);
}

/** What the Learn page offers to carry on with: the track you last finished a unit in. */
export function continueUnit(data: AppData, tracks = loadedTracks()): Pick | null {
  const last = Object.entries(data.profile.units ?? {})
    .flatMap(([key, v]) => (key.startsWith('t:') && v.t ? [{ id: key.slice(2), t: v.t }] : []))
    .sort((a, b) => b.t - a.t)
    .flatMap(({ id }) => findUnit(tracks, id) ?? [])[0];
  return (last && nextOf(data.profile, last.track, last.track.name)) || nextTrackUnit(data, Date.now(), tracks);
}
