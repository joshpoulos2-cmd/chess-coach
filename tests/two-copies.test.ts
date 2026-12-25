// The copy opened last is the one in use. An older one writes nothing, whether or not it has heard.
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { loseOwnership, mine, OWNER } from '../src/core/owner';
import { newTable, readTable, writeTable } from '../src/core/local';
import { emptyData, memoryBackend, Store, type Backend, type Disk } from '../src/core/store';

const open = async (disk: Disk) => { const s = new Store(memoryBackend(disk)); await s.init(); return s; };
const solve = (s: Store, n: number) => s.commit((tx) => { tx.profile.rushBest = n; });

describe('two copies', () => {
  it('a single copy writes, restores and checks as before, also after being loaded again or killed', async () => {
    const disk: Disk = { saved: null };
    for (let n = 1; n <= 4; n++) {
      // Each is opened without the last one saying goodbye.
      const s = await open(disk);
      await solve(s, n);
      await s.check();
      await s.replace({ ...s.data });
      await solve(s, n * 10);
      expect(s.elsewhere).toBe(false);
      expect(s.error).toBeNull();
      expect(disk.saved!.data.profile.rushBest).toBe(n * 10);
    }
  });

  it('an older copy cannot write over newer progress, even if it never heard of the newer one', async () => {
    const disk: Disk = { saved: null };
    const old = await open(disk);
    await solve(old, 1);
    const now = await open(disk);
    expect(now.data.profile.rushBest).toBe(1);
    await solve(now, 2);
    await solve(old, 99);
    expect(disk.saved!.data.profile.rushBest).toBe(2);
    expect(old.elsewhere).toBe(true);
    await solve(now, 3);
    expect(disk.saved!.data.profile.rushBest).toBe(3);
    expect(now.elsewhere).toBe(false);
  });

  it('cannot restore a backup over the copy in use', async () => {
    const disk: Disk = { saved: null };
    const old = await open(disk);
    const now = await open(disk);
    await solve(now, 5);
    await expect(old.replace(emptyData())).rejects.toThrow(/somewhere else/);
    expect(disk.saved!.data.profile.rushBest).toBe(5);
  });

  it('learns of it by asking, and takes over again by being loaded again', async () => {
    const disk: Disk = { saved: null };
    const a = await open(disk);
    const b = await open(disk);
    await a.check();
    await b.check();
    expect([a.elsewhere, b.elsewhere]).toEqual([true, false]);
    await solve(b, 7);
    const again = await open(disk);
    expect(again.data.profile.rushBest).toBe(7);
    await b.check();
    expect([again.elsewhere, b.elsewhere]).toEqual([false, true]);
  });

  it('a database that cannot answer, or a claim that fails, never stops the only copy', async () => {
    const inner = memoryBackend();
    let writes = 0;
    const flaky: Backend = {
      ...inner,
      claim: () => Promise.reject(new Error('lost')),
      mine: () => Promise.reject(new Error('lost')),
      write: (ops) => { writes++; return inner.write(ops); },
    };
    const s = new Store(flaky);
    await s.init();
    await s.check();
    await solve(s, 4);
    expect([s.elsewhere, s.unread, s.error, writes]).toEqual([false, false, null, 1]);
  });
});

describe('localStorage', () => {
  const kept = new Map<string, string>();
  beforeEach(() => {
    kept.clear();
    vi.stubGlobal('localStorage', {
      getItem: (k: string) => kept.get(k) ?? null,
      setItem: (k: string, v: string) => void kept.set(k, v),
      removeItem: (k: string) => void kept.delete(k),
    });
  });
  const table = (id: string) => newTable([{ name: 'A', time: 'none' }, { name: 'B', time: 'none' }], 0, 'turn', id);

  it('is shut to a copy left behind', () => {
    writeTable(table('local-1'));
    expect(readTable()?.id).toBe('local-1');
    kept.set(OWNER, 'a newer copy');
    writeTable(table('local-2'));
    expect(readTable()?.id).toBe('local-1');
    kept.delete(OWNER);
    expect(mine()).toBe(true);
    loseOwnership();
    writeTable(table('local-3'));
    expect(readTable()?.id).toBe('local-1');
  });
});
