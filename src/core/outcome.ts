/**
 * How the solver stands where a puzzle's line ends, judged by the engine ahead of time
 * (scripts/build-outcomes.test.ts) for the lines whose material says nothing good by itself.
 */

/** winning: 3 pawns or more, or mate. better: 1 to 3. holds: not worse now, and worse before. */
export type After = 'winning' | 'better' | 'holds';
export type Outcomes = Map<string, After>;
export interface OutcomeFile { winning: string; better: string; holds: string }

let cache: Promise<Outcomes | null> | null = null;

export const readOutcomes = (f: OutcomeFile): Outcomes => new Map((['winning', 'better', 'holds'] as const)
  .flatMap((key) => f[key].split(' ').filter(Boolean).map((id): [string, After] => [id, key])));

/** Null when the file cannot be had: the explanation then simply says less. */
export function loadOutcomes(): Promise<Outcomes | null> {
  cache ??= fetch(`${import.meta.env.BASE_URL}data/puzzles/outcomes.json`)
    .then((r) => (r.ok ? (r.json() as Promise<OutcomeFile>) : Promise.reject(new Error('missing'))))
    .then(readOutcomes)
    .catch(() => { cache = null; return null; });
  return cache;
}

/** The line under a solved puzzle: the material result, joined to the engine's judgement of the position. */
export function outcomeText(result: string | null, reason: string, after: After | undefined): string | null {
  if (!after) return result;
  const why = reason && after !== 'holds' ? ` ${reason}` : '';
  const given = result?.match(/^In this line you give up (.*)\.$/)?.[1];
  if (given) {
    const end = after === 'winning' ? 'the position you reach is winning' : after === 'better' ? 'the position you reach is better for you'
      : 'reach a position that holds';
    return `You give up ${given}, ${after === 'holds' ? 'and' : 'but'} ${end}.${why}`;
  }
  const stands = after === 'winning' ? 'The position you reach is winning.' : after === 'better' ? 'The position you reach is better for you.'
    : 'You reach a position that holds.';
  // What they could take back is already in the engine's judgement, so it is not held against it here.
  const taken = result?.match(/^(.* so far), though .* can still win (?:it all back|back more than that)\.$/)?.[1];
  if (taken) return `${taken}, and ${stands[0]!.toLowerCase()}${stands.slice(1)}${why}`;
  return `${result ? `${result} Even so, ${stands[0]!.toLowerCase()}${stands.slice(1)}` : stands}${why}`;
}
