// What is kept outside the database travels in the backup, and a damaged part of it costs nothing else.
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { makeBackup, readBackup } from '../src/core/backup';
import { applyExtras, readExtras } from '../src/core/extras';
import { clearTable, move, newTable, readTable, resign, writeTable } from '../src/core/local';
import { keepBeforeRestore, listSnapshots, memorySnapshots } from '../src/core/snapshots';
import { emptyData } from '../src/core/store';

const kept = new Map<string, string>();
beforeEach(() => {
  kept.clear();
  vi.stubGlobal('localStorage', {
    getItem: (k: string) => kept.get(k) ?? null,
    setItem: (k: string, v: string) => void kept.set(k, v),
    removeItem: (k: string) => void kept.delete(k),
  });
});

const game = () => move(move(newTable([{ name: 'Ann', time: '180+2' }, { name: 'Bo', time: '180+2' }], 0, 'turn', 'local-1'), 'e2e4'), 'e7e5');
const data = () => { const d = emptyData(); d.profile.onboarded = true; d.profile.elo.puzzle = 1234; return d; };

describe('extras in a backup', () => {
  it('carries the game on one phone and the import names to an empty phone, never the friend game', () => {
    writeTable(game());
    kept.set('user-chesscom', 'annplays');
    kept.set('user-pgn', 'Ann');
    kept.set('friend-session', '{"token":"SECRET"}');
    const before = readTable();
    const file = makeBackup(data(), 1, readExtras());
    expect(file).not.toContain('SECRET');
    kept.clear();
    const back = readBackup(file);
    applyExtras(back.extras);
    expect(readTable()).toEqual(before);
    expect(kept.get('user-chesscom')).toBe('annplays');
    expect(kept.get('user-pgn')).toBe('Ann');
    expect(kept.has('friend-session')).toBe(false);
  });

  it('keeps the old shape when there is nothing extra, and reads an old file', () => {
    const file = makeBackup(data(), 1, readExtras());
    expect(Object.keys(JSON.parse(file))).toEqual(['app', 'schema', 'exportedAt', 'data']);
    expect(readBackup(file).extras).toEqual({});
  });

  it('keeps the data where an older app looks for it', () => {
    writeTable(game());
    const file = JSON.parse(makeBackup(data(), 1, readExtras()));
    expect(Object.keys(file)).toEqual(['app', 'schema', 'exportedAt', 'data', 'extras']);
    expect(file.data.extras).toBeUndefined();
  });

  it('restores the rest when the extras part is damaged', () => {
    const good = JSON.parse(makeBackup(data(), 1));
    const bad = [5, 'x', [], null, { table: 7, names: 3 }, { table: { id: 'x' }, names: { pgn: 4 } },
      { table: { ...game(), moves: ['e2e5'] } }, { table: { ...game(), players: [null, null] } }, { table: { ...game(), end: { result: 'won' } } }];
    for (const extras of bad) {
      const r = readBackup(JSON.stringify({ ...good, extras }));
      expect(r.data.profile.elo.puzzle).toBe(1234);
      expect(r.extras).toEqual({});
    }
    const half = readBackup(JSON.stringify({ ...good, extras: { table: 'broken', names: { lichess: 'ann', pgn: 9 } } }));
    expect(half.extras).toEqual({ names: { lichess: 'ann' } });
  });

  it('leaves what the backup does not carry, and never swaps a game under way for a finished one', () => {
    writeTable(game());
    applyExtras({});
    expect(readTable()?.moves).toHaveLength(2);
    applyExtras({ table: resign({ ...game(), id: 'local-old' }, 'white') });
    expect(readTable()?.id).toBe('local-1');
    // Nor for an older one that was never finished.
    applyExtras({ table: { ...game(), id: 'local-older' } });
    expect(readTable()?.id).toBe('local-1');
  });

  it('keeps the first copy of the day when restoring twice', async () => {
    const store = memorySnapshots();
    writeTable(game());
    await keepBeforeRestore(store, data(), 1);
    clearTable();
    await keepBeforeRestore(store, data(), 2);
    await keepBeforeRestore(store, data(), 3);
    const kept = await listSnapshots(store);
    expect(kept.map((k) => k.extras.table?.id)).toEqual([undefined, 'local-1']);
  });

  it('keeps the game in the copy made before a restore', async () => {
    writeTable(game());
    const store = memorySnapshots();
    await keepBeforeRestore(store, data(), 1);
    expect((await listSnapshots(store))[0]!.extras.table?.id).toBe('local-1');
  });
});
