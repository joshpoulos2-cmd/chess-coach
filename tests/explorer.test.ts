import { describe, expect, it, vi } from 'vitest';
import openings from '#openings';
import { replay, START_FEN } from '../src/core/chess';
import { fetchMasters, openingBook, parseMasters, rows, summary, whiteScore, type Masters } from '../src/core/explorer';
import { createLichess, type Cache } from '../src/core/lichess';
import { fetchTablebase, inTablebase, parseTablebase } from '../src/core/tablebase';

const memory = (): Cache => {
  const all = new Map<string, { key: string; t: number; body: string }>();
  return { get: async (k) => all.get(k), put: async (e) => void all.set(e.key, e) };
};
const reply = (status: number, body = '') => new Response(body, { status });
const text = (b: string) => b;
const client = (fetch: (url: string, init?: RequestInit) => Promise<Response>, more: Partial<Parameters<typeof createLichess>[0]> = {}) =>
  createLichess({ fetch: fetch as typeof globalThis.fetch, cache: memory(), online: () => true, gapMs: 0, ...more });

describe('polite lookups', () => {
  it('sends a plain request and serves the saved reply next time, even offline', async () => {
    let online = true;
    const fetch = vi.fn(async (_u: string, _i?: RequestInit) => reply(200, 'hello'));
    const c = client(fetch, { online: () => online });
    expect(await c.get('u', text)).toEqual({ ok: true, data: 'hello' });
    online = false;
    expect(await c.get('u', text)).toEqual({ ok: true, data: 'hello' });
    expect(await c.get('v', text)).toEqual({ ok: false, why: 'offline' });
    expect(fetch).toHaveBeenCalledTimes(1);
    expect(fetch.mock.calls[0]![1]).toMatchObject({ credentials: 'omit', referrerPolicy: 'no-referrer' });
    expect(fetch.mock.calls[0]![1]!.headers).toBeUndefined();
  });

  it('stays silent for a minute after a 429', async () => {
    let t = 1000;
    const fetch = vi.fn(async () => reply(429));
    const c = client(fetch, { now: () => t });
    expect(await c.get('a', text)).toEqual({ ok: false, why: 'limited' });
    t += 59_000;
    expect(await c.get('b', text)).toEqual({ ok: false, why: 'limited' });
    expect(fetch).toHaveBeenCalledTimes(1);
    t += 2000;
    await c.get('b', text);
    expect(fetch).toHaveBeenCalledTimes(2);
  });

  it('gives up on a slow reply, and keeps an old saved one', async () => {
    let t = 0;
    let slow = false;
    const c = client((_u, init) => (slow
      ? new Promise((_, no) => init!.signal!.addEventListener('abort', () => no(new Error('aborted'))))
      : Promise.resolve(reply(200, 'old'))), { timeoutMs: 20, now: () => t });
    expect(await c.get('a', text)).toMatchObject({ ok: true });
    slow = true;
    expect(await c.get('b', text)).toEqual({ ok: false, why: 'failed' });
    t = 100;
    expect(await c.get('a', text, { maxAge: 10 })).toEqual({ ok: true, data: 'old' });
  });

  it('runs one at a time, spaced, and never sends a cancelled one', async () => {
    const starts: number[] = [];
    let open = 0;
    let most = 0;
    const c = client(async () => {
      starts.push(Date.now());
      most = Math.max(most, ++open);
      await new Promise((r) => setTimeout(r, 5));
      open--;
      return reply(200, 'x');
    }, { gapMs: 40 });
    const gone = new AbortController();
    const all = [c.get('a', text), c.get('b', text, { signal: gone.signal }), c.get('c', text)];
    gone.abort();
    await expect(all[1]).rejects.toThrow('Cancelled');
    await Promise.all([all[0], all[2]]);
    expect(most).toBe(1);
    expect(starts).toHaveLength(2);
    expect(starts[1]! - starts[0]!).toBeGreaterThanOrEqual(38);
  });

  it('does not save a reply it cannot read', async () => {
    const fetch = vi.fn(async () => reply(200, '<html>'));
    const c = client(fetch);
    expect(await fetchMasters(c, START_FEN)).toEqual({ ok: false, why: 'failed' });
    await fetchMasters(c, START_FEN);
    expect(fetch).toHaveBeenCalledTimes(2);
  });
});

const AFTER_E4_C5 = replay(START_FEN, ['e2e4', 'c7c5']).fens.at(-1)!;
const figures = (moves: [string, number, number, number][], extra: Partial<Masters> = {}): Masters => ({
  white: 40, draws: 30, black: 30, games: [], ...extra,
  moves: moves.map(([san, white, draws, black]) => ({ san, uci: san, white, draws, black })),
});

describe('explorer', () => {
  it('reads a masters reply, taking moves from their SAN', () => {
    const fen = 'r1bqk1nr/pppp1ppp/2n5/2b1p3/2B1P3/5N2/PPPP1PPP/RNBQK2R w KQkq - 4 4';
    const m = parseMasters(JSON.stringify({
      white: 3, draws: 2, black: 1,
      moves: [{ uci: 'e1h1', san: 'O-O', white: 2, draws: 1, black: 0 }],
      topGames: [{ id: 'fdEBFvQj', winner: null, white: { name: 'A', rating: 2800 }, black: { name: 'B', rating: 2700 }, year: 2025 }, { id: '../x' }],
    }), fen)!;
    expect(m.moves[0]!.uci).toBe('e1g1');
    expect(m.games).toEqual([{ id: 'fdEBFvQj', white: 'A', black: 'B', whiteElo: 2800, blackElo: 2700, year: 2025, result: 'Draw' }]);
  });

  it('says what the numbers mean', () => {
    expect(whiteScore({ white: 40, draws: 30, black: 30 })).toBe(55);
    expect(summary(figures([['Nf3', 30, 20, 20], ['c3', 10, 10, 10]]), 'white')).toBe('Masters mostly play Nf3 here. White scores 55%.');
    expect(summary(figures([['Nf3', 20, 15, 10], ['c3', 10, 10, 10]]), 'white')).toBe("Nf3 is the masters' usual choice for White. White scores 55%.");
    expect(summary(figures([['c3', 10, 10, 10]], { white: 3, draws: 0, black: 0 }), 'white')).toContain('Too few');
    expect(summary(figures([], { white: 0, draws: 0, black: 0 }), 'white')).toBe('No master games reach this position.');
  });

  it('lists the app openings offline and marks repertoire moves', () => {
    const italian = openings.find((o) => o.id === 'italian')!;
    const book = openingBook(openings, [italian.id]);
    const start = rows(START_FEN, book, {}, null);
    expect(start.find((r) => r.san === 'e4')!.mark).toBe('yours');
    expect(start.find((r) => r.san === 'd4')!.mark).toBeUndefined();
    const reply = rows(replay(START_FEN, ['e2e4']).fens.at(-1)!, book, {}, null);
    expect(reply.find((r) => r.san === 'e5')!.mark).toBe('met');
  });

  it('orders master moves by games and keeps unplayed repertoire moves', () => {
    const book = openingBook(openings, []);
    const masters = figures([['x', 1, 0, 0]]);
    masters.moves = [{ uci: 'b1c3', san: 'Nc3', white: 1, draws: 0, black: 0 }, { uci: 'g1f3', san: 'Nf3', white: 5, draws: 0, black: 0 }];
    const list = rows(AFTER_E4_C5, book, {}, masters);
    expect(list.slice(0, 2).map((r) => r.san)).toEqual(['Nf3', 'Nc3']);
  });
});

describe('tablebase', () => {
  const FEN = '4k3/8/8/4K3/4P3/8/8/8 w - - 0 1';

  it('only takes seven pieces or fewer, without castling', () => {
    expect(inTablebase(FEN)).toBe(true);
    expect(inTablebase(START_FEN)).toBe(false);
    expect(inTablebase('4k3/8/8/8/8/8/8/4K2R w K - 0 1')).toBe(false);
  });

  it('turns each move round to the side choosing it', () => {
    const t = parseTablebase(JSON.stringify({
      category: 'win',
      moves: [
        { san: 'Ke6', category: 'loss', dtm: -24 }, { san: 'Kd4', category: 'draw', dtm: 0 }, { san: 'Kf5', category: 'blessed-loss' },
      ],
    }), FEN)!;
    expect(t.outcome).toBe('win');
    expect(t.moves.map((m) => [m.san, m.outcome, m.mate])).toEqual([['Ke6', 'win', 13], ['Kd4', 'draw', null], ['Kf5', 'luck', null]]);
  });

  it('asks with the position only', async () => {
    const fetch = vi.fn(async (_u: string) => reply(200, '{"category":"win","moves":[]}'));
    await fetchTablebase(client(fetch), '4k3/8/8/4K3/4P3/8/8/8 w - - 3 40');
    expect(fetch.mock.calls[0]![0]).toBe(`https://tablebase.lichess.ovh/standard?fen=${encodeURIComponent('4k3/8/8/4K3/4P3/8/8/8 w - - 3 1')}`);
  });
});
