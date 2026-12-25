import { describe, expect, it, vi } from 'vitest';
import { autoImport, EVERY, newGames, rememberAccount } from '../src/core/autoImport';
import { makeBackup, readBackup } from '../src/core/backup';
import { seedRatings } from '../src/core/rating';
import { fetchChessCom, fetchLichess, pgnToGame } from '../src/core/importGames';
import { KEEP, listSnapshots, memorySnapshots, takeSnapshot } from '../src/core/snapshots';
import { emptyData, memoryBackend, Store } from '../src/core/store';
import type { Game } from '../src/core/types';

const pgn = (result: string, extra = '') =>
  `[White "me"]\n[Black "them"]\n[Result "${result}"]\n[Date "2026.12.20"]\n[WhiteElo "1040"]\n[BlackElo "990"]\n[TimeControl "600"]\n${extra}\n1. e4 e5 2. Nf3 ${result}`;
const game = (id: string, t: number, result: Game['result'] = '1-0'): Game =>
  ({ ...pgnToGame(pgn(result), 'chesscom', 'me'), id, t });

const ready = async () => {
  const s = new Store(memoryBackend());
  await s.init();
  s.data.profile.onboarded = true;
  s.data.profile.puzzleRd = 350;
  s.data.profile.ratingsVersion = 10;
  s.data.profile.tc = seedRatings(s.data.profile);
  s.data.profile.roadmapStart = 1;
  return s;
};

describe('imported games', () => {
  it('reads your rating and clock category from online games only', () => {
    expect(pgnToGame(pgn('1-0'), 'chesscom', 'me')).toMatchObject({ userElo: 1040, category: 'rapid', control: '600+0' });
    expect(pgnToGame(pgn('1-0'), 'lichess', 'them')).toMatchObject({ userElo: 990 });
    expect(pgnToGame(pgn('1-0'), 'pgn').userElo).toBeUndefined();
  });
  it('asks only with plain GET requests', async () => {
    const calls: [string, RequestInit][] = [];
    vi.stubGlobal('navigator', { onLine: true });
    vi.stubGlobal('fetch', async (url: string, init: RequestInit) => {
      calls.push([url, init]);
      const body = url.endsWith('archives') ? { archives: ['https://api.chess.com/pub/player/me/games/2026/12'] }
        : { games: [{ pgn: pgn('1-0'), rules: 'chess' }] };
      return url.includes('lichess') ? new Response(pgn('0-1')) : new Response(JSON.stringify(body));
    });
    await fetchChessCom('Me');
    await fetchLichess('me');
    vi.unstubAllGlobals();
    for (const [url, init] of calls) {
      expect(url).toMatch(/^https:\/\/(api\.chess\.com\/pub\/|lichess\.org\/api\/games\/user\/)/);
      expect(init).toMatchObject({ method: 'GET', credentials: 'omit', referrerPolicy: 'no-referrer' });
      expect(Object.keys(init.headers ?? {}).filter((k) => k !== 'Accept')).toEqual([]);
    }
  });
  it('checks at most every six hours, adds only newer games and stays quiet on failure', async () => {
    const s = await ready();
    const now = Date.UTC(2026, 11, 24);
    await s.commit((tx) => rememberAccount(tx.profile, 'chesscom', 'me', [game('a', now - 1000)], now));
    const fetcher = vi.fn(async () => [game('a', now - 1000), game('b', now + 10, '0-1'), game('c', now + 20)]);
    const fetchers = { chesscom: fetcher, lichess: async () => [] };
    await autoImport(s, fetchers, now + 1000, true);
    expect(fetcher).not.toHaveBeenCalled();
    await autoImport(s, fetchers, now + EVERY, false);
    await autoImport(s, { ...fetchers, chesscom: () => Promise.reject(new Error('x')) }, now + EVERY, true);
    expect(Object.keys(s.data.games)).toEqual([]);
    await autoImport(s, fetchers, now + EVERY, true);
    expect(Object.keys(s.data.games)).toEqual(['b', 'c']);
    const found = newGames(s.data.games, now + EVERY);
    expect([found.count, found.suggest!.id]).toEqual([2, 'b']);
    expect(s.data.profile.external!['chesscom:rapid']!.elo).toBe(1040);
    await s.commit((tx) => { tx.profile.accounts!.chesscom!.check = false; });
    await autoImport(s, fetchers, now + 3 * EVERY, true);
    expect(fetcher).toHaveBeenCalledTimes(1);
    expect(readBackup(makeBackup(s.data)).data).toEqual(s.data);
  });
});

describe('snapshots', () => {
  it('keeps the first state of each of the last five days', async () => {
    const snaps = memorySnapshots();
    const data = emptyData();
    await takeSnapshot(snaps, data);
    expect(await snaps.days()).toEqual([]);
    data.profile.onboarded = true;
    const day = (i: number) => Date.UTC(2026, 11, 1 + i, 12);
    for (let i = 0; i < 8; i++) {
      data.profile.elo.puzzle = 900 + i;
      await takeSnapshot(snaps, data, day(i));
      data.profile.elo.puzzle = 100;
      await takeSnapshot(snaps, data, day(i));
    }
    const list = await listSnapshots(snaps);
    expect(list).toHaveLength(KEEP);
    expect(list.map((x) => x.data.profile.elo.puzzle)).toEqual([907, 906, 905, 904, 903]);
  });
});
