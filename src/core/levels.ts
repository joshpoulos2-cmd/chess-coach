import type { Bot } from './bots';

/** The picker's levels, by rating, so it holds whatever the roster is. */
const LEVELS = [['Beginner', 0], ['Intermediate', 1000], ['Advanced', 1500], ['Master', 2000], ['Engine', 2500]] as const;

export const levelOf = (elo: number): string => LEVELS.filter(([, from]) => elo >= from).at(-1)?.[0] ?? LEVELS[0][0];

/** Each level that has anyone in it, weakest first. */
export function byLevel(bots: Bot[]): [string, Bot[]][] {
  const sorted = [...bots].sort((a, b) => a.elo - b.elo);
  return LEVELS.map(([name]) => [name, sorted.filter((b) => levelOf(b.elo) === name)] as [string, Bot[]])
    .filter(([, list]) => list.length > 0);
}
