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
