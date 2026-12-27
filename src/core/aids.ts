// Which board aids a game shows, and whether it lets a move be taken back. Each kind of game keeps its own.
import type { Aids, Settings } from './types';

export type GameKind = keyof NonNullable<Settings['takebacks']>;

export const takebacksOf = (s: Settings): Record<GameKind, boolean> => ({
  bots: s.takebacks?.bots !== false, coach: s.takebacks?.coach !== false, friends: s.takebacks?.friends !== false,
});

export function setTakebacks(s: Settings, kind: GameKind, on: boolean) {
  s.takebacks = { ...s.takebacks, [kind]: on };
}

export const NO_AIDS: Aids = { bar: false, suggest: false, threats: false, feedback: false };

/** For a bot game. With Rated or With help chosen what was picked is kept, but hidden. */
export const botAids = (s: Settings): Aids => (s.botMode === 'rated' || s.botMode === 'help' ? NO_AIDS : s.aids);

/** For a game with the coach. Until one is changed: everything but suggestions, which follow the bot games. */
export const coachAidsOf = (s: Settings): Aids => s.coachAids ?? { bar: true, threats: true, feedback: true, suggest: s.aids.suggest };

/** Aids chosen for bot games. Switching one on is choosing Custom. */
export function setBotAids(s: Settings, next: Aids) {
  s.aids = next;
  if (Object.values(next).some(Boolean)) s.botMode = 'custom';
  else if (s.botMode !== 'custom') delete s.botMode;
}
