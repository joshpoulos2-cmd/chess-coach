import { get } from './importGames';
import { RD_START, seedRatings } from './rating';
import type { ImportSource, Profile, RealRating, Speed } from './types';

export const SPEEDS: [Speed, string][] = [['rapid', 'Rapid'], ['blitz', 'Blitz'], ['bullet', 'Bullet']];

/** Both sites allow only these, which also keeps a name from changing the address. */
export const validName = (name: string) => /^[A-Za-z0-9_-]{2,30}$/.test(name);

export const statsUrl = (source: ImportSource, name: string) =>
  source === 'chesscom'
    ? `https://api.chess.com/pub/player/${encodeURIComponent(name.toLowerCase())}/stats`
    : `https://lichess.org/api/user/${encodeURIComponent(name)}`;

const field = (v: unknown, key: string) => (v as Record<string, unknown> | null | undefined)?.[key];

/** chess.com: chess_rapid.last.rating. Lichess: perfs.rapid.rating, when games were played. */
export function readStats(source: ImportSource, json: unknown): RealRating['ratings'] {
  const out: RealRating['ratings'] = {};
  for (const [speed] of SPEEDS) {
    let v: unknown;
    if (source === 'chesscom') v = field(field(field(json, `chess_${speed}`), 'last'), 'rating');
    else {
      const perf = field(field(json, 'perfs'), speed);
      // Lichess lists 1500 for a speed never played.
      if (Number(field(perf, 'games')) > 0) v = field(perf, 'rating');
    }
    if (typeof v === 'number' && Number.isFinite(v) && v > 0 && v < 4000) out[speed] = Math.round(v);
  }
  return out;
}

export async function fetchReal(source: ImportSource, name: string, now = Date.now()): Promise<RealRating> {
  if (!validName(name)) throw new Error('A username has only letters, numbers, dashes and underscores.');
  const json: unknown = await (await get(statsUrl(source, name))).json();
  const ratings = readStats(source, json);
  if (!Object.keys(ratings).length) throw new Error('That player has no rapid, blitz or bullet rating.');
  return { source, name, at: now, ratings };
}

/** Rated games played here, on any clock. */
export const ratedGames = (p: Profile) => p.count.play + Object.values(p.tc ?? {}).reduce((s, r) => s + r.n, 0);

/** Starts every Play rating from the outside one for that clock, or the nearest there is. Still unsure. */
export function startFrom(p: Profile, ratings: RealRating['ratings'], now = Date.now()) {
  const usual = ratings.rapid ?? ratings.blitz ?? ratings.bullet;
  if (usual === undefined) return;
  p.elo.play = usual;
  p.rd = RD_START;
  p.ratedAt = now;
  const tc = (p.tc ??= seedRatings(p));
  for (const [speed] of SPEEDS) tc[speed] = { elo: ratings[speed] ?? usual, n: tc[speed].n, rd: RD_START, t: now };
}
