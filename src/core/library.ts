import { category, parseControl, type Category } from './clock';
import type { Color, Game } from './types';
import { yours } from './yours';

export interface Filters {
  text: string;
  result: 'all' | 'won' | 'lost' | 'drawn';
  colour: 'all' | Color;
  clock: 'all' | Category;
  source: 'all' | Game['source'];
}
export const NO_FILTERS: Filters = { text: '', result: 'all', colour: 'all', clock: 'all', source: 'all' };
export const PAGE = 30;

export function outcome(g: Game): 'won' | 'lost' | 'drawn' | 'open' {
  if (g.result === '*' || !yours(g)) return 'open';
  if (g.result === '1/2-1/2') return 'drawn';
  return (g.result === '1-0') === (g.userColor === 'white') ? 'won' : 'lost';
}

export const clockOf = (g: Game): Category => g.category ?? category(g.control ? parseControl(g.control) : null);

export function filterGames(games: Game[], f: Filters): Game[] {
  const text = f.text.trim().toLowerCase();
  return games
    .filter((g) => (!text || `${g.white} ${g.black} ${g.opening ?? ''}`.toLowerCase().includes(text))
      && (f.result === 'all' || outcome(g) === f.result)
      && (f.colour === 'all' || g.userColor === f.colour)
      && (f.clock === 'all' || clockOf(g) === f.clock)
      && (f.source === 'all' || g.source === f.source))
    .sort((a, b) => b.t - a.t);
}

/** Opening names use either spelling and add variations after a colon; the order matters. */
const MATCHES: [RegExp, string][] = [
  [/najdorf/i, 'sicilian'], [/dragon/i, 'dragon'], [/sicilian/i, 'sicilian'], [/italian/i, 'italian'], [/london/i, 'london'],
  [/queen's gambit declined/i, 'qgd'], [/slav/i, 'slav'], [/queen's gambit/i, 'qg'], [/ruy lopez/i, 'ruy'], [/caro-kann/i, 'caro'],
  [/french/i, 'french'], [/king's indian defen/i, 'kid'], [/scotch/i, 'scotch'], [/vienna gambit/i, 'vienna'], [/vienna/i, 'vienna'],
  [/king's gambit/i, 'kingsgambit'], [/english/i, 'english'], [/catalan/i, 'catalan'], [/scandinavian/i, 'scandi'],
  [/nimzo-indian/i, 'nimzo'], [/dutch/i, 'dutch'],
];

export interface OpeningStat { name: string; colour: Color; games: number; score: number; /** Id in content/openings for your side. */ id?: string }

export function openingStats(games: (Game & { opening?: string })[], openings: { id: string; side: Color }[]): OpeningStat[] {
  const rows = new Map<string, OpeningStat & { points: number }>();
  for (const g of games) {
    const o = outcome(g);
    // ECO names look like "B90 Sicilian Defense: Najdorf".
    const full = g.opening?.replace(/^[A-E]\d\d /, '');
    if (!full || o === 'open') continue;
    const name = full.split(':')[0]!.trim();
    const key = `${name}|${g.userColor}`;
    const row = rows.get(key) ?? { name, colour: g.userColor, games: 0, score: 0, points: 0 };
    row.games++;
    row.points += o === 'won' ? 1 : o === 'drawn' ? 0.5 : 0;
    row.score = Math.round((100 * row.points) / row.games);
    const match = MATCHES.find(([re]) => re.test(full))?.[1];
    if (!row.id && match && openings.some((x) => x.id === match && x.side === g.userColor)) row.id = match;
    rows.set(key, row);
  }
  return [...rows.values()].map(({ points: _, ...r }) => r).sort((a, b) => b.games - a.games || a.name.localeCompare(b.name));
}
