import { posKey } from './chess';

export type Eco = Record<string, [string, string]>;
let cache: Promise<Eco> | null = null;

export function loadEco(): Promise<Eco> {
  cache ??= fetch(`${import.meta.env.BASE_URL}data/eco.json`)
    .then((r) => (r.ok ? (r.json() as Promise<Eco>) : {}))
    .catch(() => { cache = null; return {}; });
  return cache;
}

/** Name of the deepest known position in the game. */
export function openingName(eco: Eco, fens: string[]): string | undefined {
  for (let i = fens.length - 1; i > 0; i--) {
    const hit = eco[posKey(fens[i]!)];
    if (hit) return `${hit[0]} ${hit[1]}`.replace(/Defense/g, 'Defence');
  }
  return undefined;
}

/** Named, but bad habits: a learner should not be told that these are known opening moves and left at that. */
const POOR = /^(Amar Opening|Barnes (Opening|Defense)|Bongcloud|Borg Defense|Englund Gambit|Fred Defense|Goldsmith Defense|Grob Opening|Kádas Opening|Latvian Gambit|Ware (Opening|Defense)|King's Pawn Game: (Damiano Defense|Wayward Queen|Napoleon))/;

/** Whether the position belongs to an opening worth calling Book. The engine grades the rest. */
export function isBook(eco: Eco, key: string): boolean {
  const name = eco[key]?.[1];
  return !!name && !POOR.test(name);
}
