import { Chess } from 'chess.js';
import { describe, expect, it } from 'vitest';
import { START_FEN } from '../src/core/chess';
import { isSetUp, ODDS_PIECES, oddsFen, PAWNS_FEN } from '../src/core/odds';
import { recordGame } from '../src/core/record';
import { memoryBackend, Store } from '../src/core/store';

describe('odds', () => {
  it('takes one piece off a legal starting position', () => {
    for (const [piece] of ODDS_PIECES)
      for (const side of ['white', 'black'] as const) {
        const c = new Chess(oddsFen(piece, side));
        expect(c.board().flat().filter(Boolean)).toHaveLength(31);
        expect(c.board().flat().filter((p) => p?.color === side[0])).toHaveLength(15);
      }
    expect(oddsFen('rook', 'black').split(' ')[2]).toBe('KQk');
    expect(new Chess(PAWNS_FEN).moves()).toHaveLength(18);
    expect(isSetUp({ startFen: START_FEN })).toBe(false);
    expect(isSetUp({ startFen: START_FEN, from: 6 })).toBe(true);
    expect(isSetUp({ startFen: PAWNS_FEN })).toBe(true);
  });

  it('keeps Elo and the opponent record unchanged', async () => {
    const store = new Store(memoryBackend());
    await store.init();
    const before = structuredClone(store.data.profile);
    await recordGame(store, {
      id: 'g', t: 1, source: 'bot', white: 'You', black: 'Pip 800', result: '1-0', userColor: 'white',
      startFen: oddsFen('queen', 'black'), moves: ['e2e4'], botElo: 800, bot: 'pip', rated: false,
    }, null);
    expect(store.data.profile.elo).toEqual(before.elo);
    expect(store.data.profile.botRecord).toBeUndefined();
    expect(store.data.games.g).toBeDefined();
  });
});
