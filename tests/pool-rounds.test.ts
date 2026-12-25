// A pool heard in full starts again, on its own, and never repeats before all of it has been heard.
import { expect, it } from 'vitest';
import { hearPooled, remark, type Memory, type Voice } from '../src/core/banter';
import { forgetPool, heardIds, loadPool } from '../src/core/pools';

/** A small pool of each kind, four to a file, told in the index's order. */
const files: Record<string, number[][]> = { facts: [[0, 1, 2, 3], [4, 5, 6, 7]], theories: [[0, 1, 2], [3, 4, 5]] };
const names: Record<string, string[]> = { facts: ['1.json', '2.json'], theories: ['1.json', '2.json'] };
const get = async (path: string) => {
  const [dir, file] = path.split('/') as [string, string];
  if (file === 'index.json') return { version: files[dir]!.flat().length, files: names[dir] };
  return files[dir]![Number(file.replace('.json', '')) - 1]!.map((id) => ({ id, text: `${dir} ${id}`, topic: 'odd', page: 'x' }));
};
const voice: Voice = { id: 'x', lines: { start: 's', win: 'w', lose: 'l' }, hello: [], react: {}, teach: [], rants: [] } as never;

/** Tells `n` pieces from the facts pool, the way the screen does it, each in a game of its own. */
async function tell(memory: Memory, n: number) {
  const told: number[] = [];
  let items: Awaited<ReturnType<typeof loadPool>>['items'] = [];
  while (told.length < n) {
    const kept = (memory.pools ??= {}).f;
    const heard = heardIds(kept?.bits);
    if (!items.some((f) => !heard(f.id))) {
      forgetPool();
      const found = await loadPool('facts', kept?.bits, kept?.at, get);
      items = found.items;
      if (found.exhausted) delete memory.pools.f;
      else memory.pools.f = { ...memory.pools.f, at: found.at };
    }
    const e = remark({ voice, said: [{ ply: 0, key: 'h0', say: 's' }], heard: [], pools: [{ key: 'f', items, bits: memory.pools.f?.bits }] },
      { ply: 2, hot: false, tags: new Set(), reasons: [] })!;
    const id = Number(e.key.slice(2));
    hearPooled(memory, 'f', id);
    told.push(id);
  }
  return told;
}

it('goes round again and again, all of the pool each time, the earliest files first, leaving the other pool alone', async () => {
  const memory: Memory = { heard: {}, pools: { t: { bits: 'Aw==', at: '6:0' } } };
  const told = await tell(memory, 24);
  for (const round of [told.slice(0, 8), told.slice(8, 16), told.slice(16)]) {
    expect([...round].sort()).toEqual([0, 1, 2, 3, 4, 5, 6, 7]);
    expect(round.slice(0, 4).every((id) => id < 4)).toBe(true);
  }
  expect(memory.pools!.t).toEqual({ bits: 'Aw==', at: '6:0' });
});

it('serves entries gained later before anything comes round again', async () => {
  const memory: Memory = { heard: {} };
  await tell(memory, 8);
  files.facts!.push([8, 9]);
  names.facts!.push('3.json');
  expect((await tell(memory, 2)).sort()).toEqual([8, 9]);
  // And in a later round, new ones the index puts first are told first.
  await tell(memory, 4);
  files.facts!.push([10, 11]);
  names.facts!.unshift('4.json');
  expect((await tell(memory, 2)).sort((a, b) => a - b)).toEqual([10, 11]);
});
