import { expect, it } from 'vitest';
import { reopening } from '../src/core/idb';
import { memoryBackend, Store, type Backend } from '../src/core/store';

const db = () => ({ closed: false, close() { this.closed = true; } });

it('opens afresh after a lost or silent connection', async () => {
  const opened: ReturnType<typeof db>[] = [];
  const use = reopening(async () => { opened.push(db()); return opened.at(-1)!; }, 20);
  const lost = await use(async (d) => { if (d === opened[0]) throw new Error('Connection to Indexed Database server lost'); return 'ok'; });
  expect([lost, opened.length, opened[0]!.closed]).toEqual(['ok', 2, true]);
  // A request that never answers.
  expect(await use((d) => (d === opened[1] ? new Promise<string>(() => {}) : Promise.resolve('ok')))).toBe('ok');
  expect(opened.length).toBe(3);
  await expect(use(() => Promise.reject(new Error('still broken')))).rejects.toThrow('still broken');
});

it('saves what failed to save with the next write, and takes the warning down', async () => {
  const real = memoryBackend();
  let broken = false;
  const backend: Backend = { ...real, write: (ops) => (broken ? Promise.reject(new Error('lost')) : real.write(ops)) };
  const store = new Store(backend);
  await store.init();
  broken = true;
  await store.commit((tx) => tx.log({ id: 'a', t: 1, k: 'puzzle' } as never));
  expect(store.error).toMatch('not being saved');
  broken = false;
  await store.commit((tx) => { tx.profile.rushBest = 3; });
  expect(store.error).toBeNull();
  const saved = (await real.load())!.data;
  expect([saved.log.map((e) => e.id), saved.profile.rushBest]).toEqual([['a'], 3]);
});
