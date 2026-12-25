// Changing which side you say you played must not leave the other side's mistakes in your reviews.
import { expect, it } from 'vitest';
import { keepTable, newTable, resign, move, tableRecord } from '../src/core/local';
import { newCard } from '../src/core/srs';
import { memoryBackend, Store } from '../src/core/store';

it('drops mistake cards when the colour changes, and keeps them when it does not', async () => {
  const store = new Store(memoryBackend());
  let t = newTable([{ name: 'A', time: 'none' }, { name: 'B', time: 'none' }], 0, 'turn', 'local-1');
  t = resign(move(t, 'e2e4'), 'black');
  const id = 'm:local-1:0';
  const keep = (mine: 'white' | 'black') => store.commit((tx) => keepTable(tx, tableRecord({ ...t, mine })));
  await keep('white');
  await store.commit((tx) => tx.card(newCard(id, { kind: 'mistake', fen: 'x', accept: ['e2e4'], best: 'e2e4', note: '', gameId: 'local-1' })));
  await keep('white');
  expect(store.data.cards[id]).toBeDefined();
  await keep('black');
  expect(store.data.cards[id]).toBeUndefined();
  expect(store.data.games['local-1']!.userColor).toBe('black');
});
