import { noteDeviation } from './record';
import { fetchChessCom, fetchLichess } from './importGames';
import type { Store } from './store';
import type { Game, ImportSource, Profile } from './types';

export const EVERY = 6 * 3_600_000;
const FRESH_DAYS = 14 * 86_400_000;

export const FETCHERS: Record<ImportSource, (user: string) => Promise<Game[]>> = { chesscom: fetchChessCom, lichess: fetchLichess };
export const SOURCE_NAME: Record<ImportSource, string> = { chesscom: 'chess.com', lichess: 'Lichess' };

/** The newest rating each clock category carries, kept as a reality check beside ours. */
export function noteRatings(p: Profile, source: ImportSource, games: Game[]) {
  for (const g of [...games].sort((a, b) => a.t - b.t)) {
    if (!g.userElo || !g.category) continue;
    const key = `${source}:${g.category}` as const;
    if (!p.external?.[key] || p.external[key].t <= g.t) (p.external ??= {})[key] = { elo: g.userElo, t: g.t };
  }
}

/** After a successful search by hand. Keeps the earlier on or off choice for the same name. */
export function rememberAccount(p: Profile, source: ImportSource, name: string, games: Game[], now = Date.now()) {
  const old = p.accounts?.[source];
  const same = old?.name.toLowerCase() === name.toLowerCase();
  (p.accounts ??= {})[source] = {
    name, check: same ? old!.check : true, last: now,
    seen: Math.max(same ? old!.seen : 0, ...games.map((g) => g.t)),
  };
  noteRatings(p, source, games);
}

/** Looks for new games, quietly, at most every six hours. */
export async function autoImport(store: Store, fetchers = FETCHERS, now = Date.now(), online = navigator.onLine) {
  if (!online) return;
  for (const source of Object.keys(fetchers) as ImportSource[]) {
    const account = store.data.profile.accounts?.[source];
    if (!account?.check || now - account.last < EVERY) continue;
    let games: Game[];
    try { games = await fetchers[source](account.name); } catch { continue; }
    await store.commit((tx) => {
      const current = tx.profile.accounts?.[source];
      // Removed or changed while we were fetching.
      if (!current?.check || current.name !== account.name) return;
      for (const g of games) if (g.t > current.seen && !tx.data.games[g.id]) { tx.game({ ...g, fresh: true }); noteDeviation(tx, g); }
      current.seen = Math.max(current.seen, ...games.map((g) => g.t));
      current.last = now;
      noteRatings(tx.profile, source, games);
    });
  }
}

const lost = (g: Game) => (g.result === '1-0' && g.userColor === 'black') || (g.result === '0-1' && g.userColor === 'white');

/** New unreviewed games, and the one that teaches most: the latest loss. */
export function newGames(games: Record<string, Game>, now = Date.now()) {
  const list = Object.values(games).filter((g) => g.fresh && !g.review && now - g.t < FRESH_DAYS).sort((a, b) => b.t - a.t);
  return { count: list.length, suggest: list.find(lost) ?? list[0] ?? null };
}
