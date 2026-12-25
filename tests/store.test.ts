import { describe, expect, it } from 'vitest';
import { makeBackup, readBackup } from '../src/core/backup';
import { recordPuzzle, recordReview } from '../src/core/record';
import { memoryBackend, Store, type Backend } from '../src/core/store';
import { buildPlan } from '../src/core/daily';
import { pgnToGame } from '../src/core/importGames';

const puzzle = { id: 'p1', fen: '6k1/2p2ppp/8/8/8/8/5PPP/RR4K1 b - - 0 1', moves: ['c7c5', 'a1a8'], rating: 800, themes: ['mateIn1'] };

describe('store', () => {
  it('keeps both of two rapid writes', async () => {
    const backend = memoryBackend();
    const store = new Store(backend);
    await store.init();
    await Promise.all([
      recordPuzzle(store, puzzle, { ok: true, ms: 100, mode: 'train' }),
      recordPuzzle(store, { ...puzzle, id: 'p2' }, { ok: false, ms: 100, mode: 'train' }),
    ]);
    const reloaded = new Store(backend);
    await reloaded.init();
    expect(reloaded.data.log).toHaveLength(2);
    expect(reloaded.data.cards['p:p2']).toBeDefined();
    expect(reloaded.data.profile.count.puzzle).toBe(2);
  });

  it('never changes Elo on a review repeat', async () => {
    const store = new Store(memoryBackend());
    await store.init();
    await recordPuzzle(store, puzzle, { ok: false, ms: 100, mode: 'train' });
    const elo = store.data.profile.elo.puzzle;
    await recordReview(store, store.data.cards['p:p1']!, { wrong: false, hint: false, ms: 100 });
    expect(store.data.profile.elo.puzzle).toBe(elo);
  });

  it('round trips through export and import', async () => {
    const a = new Store(memoryBackend());
    await a.init();
    await recordPuzzle(a, puzzle, { ok: false, ms: 100, mode: 'train' });
    const { data, summary } = readBackup(makeBackup(a.data, Date.UTC(2026, 11, 24, 12)));
    expect(summary).toBe(`1 puzzles, Elo ${a.data.profile.elo.puzzle}, 24 Dec`);
    const b = new Store(memoryBackend());
    await b.init();
    await b.replace(data);
    expect(b.data).toEqual(a.data);
  });

  it('rejects bad files', () => {
    expect(() => readBackup('nope')).toThrow(/not a Chess Coach backup/);
    expect(() => readBackup('{"app":"chess-coach","schema":1,"exportedAt":1,"data":{"profile":{}}}')).toThrow(/damaged/);
    expect(() => readBackup('{"app":"chess-coach","schema":99,"exportedAt":1,"data":null}')).toThrow();
  });

  it('does not overwrite data it failed to read', async () => {
    let writes = 0;
    const broken: Backend = {
      load: () => Promise.reject(new Error('boom')),
      write: async () => { writes++; },
      replace: async () => {},
    };
    const store = new Store(broken);
    await store.init();
    await recordPuzzle(store, puzzle, { ok: true, ms: 1, mode: 'train' });
    expect(writes).toBe(0);
    expect(store.error).toBeTruthy();
  });
});

describe('plan and import', () => {
  it('builds three or four steps at every length', async () => {
    const store = new Store(memoryBackend());
    await store.init();
    for (const minutes of [10, 20, 30] as const) {
      store.data.profile.settings.minutes = minutes;
      const n = buildPlan(store.data).steps.length;
      expect(n).toBeGreaterThanOrEqual(3);
      expect(n).toBeLessThanOrEqual(4);
    }
  });
  it('reads a PGN and rejects variants', () => {
    const g = pgnToGame('[White "a"]\n[Black "Bob"]\n[Result "0-1"]\n\n1. f3 e5 2. g4 Qh4# 0-1', 'pgn', 'bob');
    expect(g).toMatchObject({ userColor: 'black', result: '0-1', moves: ['f2f3', 'e7e5', 'g2g4', 'd8h4'] });
    expect(() => pgnToGame('[Variant "Atomic"]\n\n1. e4 *', 'pgn')).toThrow(/not supported/);
  });
});
