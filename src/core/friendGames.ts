/** Games against a friend, once they are over: the library and the score between you. */
import { START_FEN } from './chess';
import { gameCategory, ratingNow } from './howPlayed';
import { gameId, myColor, type SessionData } from './friend';
import { recordGame } from './record';
import type { Store } from './store';
import type { Game } from './types';

export function friendRecord(d: SessionData, at = Date.now()): Game {
  const g = d.game!;
  const mine = myColor(d);
  const name = d.them!.name;
  return {
    id: gameId(d), t: at, source: 'friend', userColor: mine, startFen: START_FEN, moves: g.moves,
    white: mine === 'white' ? 'You' : name, black: mine === 'black' ? 'You' : name,
    result: g.end!.result, rated: false,
    ...(g.clock ? { control: `${g.clock.base / 1000}+${g.clock.inc / 1000}` } : {}),
  };
}

/**
 * Saves a finished game through the usual path, once. Should the two phones have ended it differently
 * and then agreed, the saved result is corrected. Nothing here touches Elo.
 */
export function saveFriendGame(store: Store, d: SessionData): Promise<void> | null {
  if (!d.game?.end || !d.them || !d.game.moves.length) return null;
  const record = friendRecord(d);
  const old = store.data.games[record.id];
  if (!old) return recordGame(store, { ...record, ...ratingNow(store.data.profile, gameCategory(record)) }, null);
  if (old.result === record.result && old.moves.join() === record.moves.join()) return null;
  const { review: _, ...kept } = old;
  return store.commit((tx) => tx.game({ ...kept, moves: record.moves, result: record.result }));
}

export interface Score { name: string; won: number; lost: number; drawn: number }

/** Head to head by the name each friend played under, most played first. */
export function headToHead(games: Game[]): Score[] {
  const rows = new Map<string, Score>();
  for (const g of games) {
    if (g.source !== 'friend' || g.result === '*') continue;
    const name = g.userColor === 'white' ? g.black : g.white;
    const row = rows.get(name) ?? { name, won: 0, lost: 0, drawn: 0 };
    if (g.result === '1/2-1/2') row.drawn++;
    else if ((g.result === '1-0') === (g.userColor === 'white')) row.won++;
    else row.lost++;
    rows.set(name, row);
  }
  const total = (s: Score) => s.won + s.lost + s.drawn;
  return [...rows.values()].sort((a, b) => total(b) - total(a) || a.name.localeCompare(b.name));
}

export const scoreText = (s: Score) => `${s.won} won, ${s.lost} lost, ${s.drawn} drawn`;
