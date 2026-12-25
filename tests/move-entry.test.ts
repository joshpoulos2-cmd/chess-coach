import { expect, test } from 'vitest';
import { START_FEN } from '../src/core/chess';
import { choices, destinations, movers, saidMove, typedMove } from '../src/core/moveEntry';

const typed = (fen: string, text: string, color: 'w' | 'b' = 'w') => {
  const got = typedMove(text, choices(fen, color));
  return 'problem' in got ? got.problem : got.move.from + got.move.to + (got.move.promotion ?? '');
};

test('the pieces that can move are listed with their squares, and only for the side asked', () => {
  const all = choices(START_FEN, 'w');
  expect(movers(all).map((m) => m.label).slice(0, 3)).toEqual(['Knight on b1', 'Knight on g1', 'Pawn on a2']);
  expect(destinations(all, 'g1').map((d) => d.label)).toEqual(['f3', 'h3']);
  expect(choices(START_FEN, 'b')).toEqual([]);
});

test('captures, castling, en passant and promotion are named', () => {
  const castle = 'r3k2r/8/8/4p3/3P4/8/8/R3K2R w KQkq - 0 1';
  const labels = (from: string, fen = castle) => destinations(choices(fen, 'w'), from).map((d) => d.label);
  expect(labels('d4')).toContain('takes pawn on e5');
  expect(labels('e1')).toEqual(expect.arrayContaining(['castles short, to g1', 'castles long, to c1']));
  expect(labels('e5', '4k3/8/8/3pP3/8/8/8/4K3 w - d6 0 2')).toEqual(['takes pawn on d6, en passant', 'e6']);
  expect(destinations(choices('8/P3k3/8/8/8/8/8/4K3 w - - 0 1', 'w'), 'a7')).toEqual([{ to: 'a8', label: 'a8', promotes: true }]);
});

test('typed moves are understood, in notation or as two squares', () => {
  for (const [text, uci] of [['Nf3', 'g1f3'], ['nf3', 'g1f3'], ['e4', 'e2e4'], ['e2e4', 'e2e4'], ['E2-E4', 'e2e4'], ['g1 to f3', 'g1f3'], ['Ng1f3', 'g1f3']]) {
    expect(typed(START_FEN, text!)).toBe(uci);
  }
  expect(typed(START_FEN, 'Nf6')).toBe('none');
  expect(typed(START_FEN, 'e2e5')).toBe('none');
  expect(typed(START_FEN, '')).toBe('none');
  const castle = 'r3k2r/8/8/8/8/8/8/R3K2R w KQkq - 0 1';
  expect(typed(castle, 'O-O')).toBe('e1g1');
  expect(typed(castle, '0-0-0')).toBe('e1c1');
  expect(typed(castle, 'castle short')).toBe('e1g1');
});

test('an unclear typed move asks which piece', () => {
  const rooks = '4k3/8/8/8/8/8/4K3/R6R w - - 0 1';
  expect(typed(rooks, 'Rd1')).toBe('which');
  expect(typed(rooks, 'Rad1')).toBe('a1d1');
  // A small b is the pawn and a capital the bishop.
  const both = '4k3/8/8/8/8/2p5/1P6/B3K3 w - - 0 1';
  expect(typed(both, 'bxc3')).toBe('b2c3');
});

test('a typed promotion queens unless another piece is asked for', () => {
  const fen = '8/P3k3/8/8/8/8/8/4K3 w - - 0 1';
  expect(typed(fen, 'a8')).toBe('a7a8q');
  expect(typed(fen, 'a7a8')).toBe('a7a8q');
  expect(typed(fen, 'a8=N')).toBe('a7a8n');
  expect(typed(fen, 'a7a8r')).toBe('a7a8r');
});

test('premoves are offered off turn, from the squares the board would accept', () => {
  const all = choices(START_FEN, 'b', (from) => (from === 'g8' ? ['f6', 'e7'] : []));
  expect(destinations(all, 'g8').map((d) => d.label)).toEqual(['e7', 'f6']);
  expect(typedMove('Nf6', all)).toMatchObject({ move: { from: 'g8', to: 'f6' } });
});

test('a move is said in words, with check and mate', () => {
  const e4 = 'rnbqkbnr/pppppppp/8/8/4P3/8/PPPP1PPP/RNBQKBNR b KQkq - 0 1';
  expect(saidMove(e4, ['e2', 'e4'], START_FEN)).toBe('White pawn e2 to e4.');
  expect(saidMove('4k3/8/8/4P3/8/8/8/4K3 b - - 0 1', ['d4', 'e5'], '4k3/8/8/4p3/3P4/8/8/4K3 w - - 0 1'))
    .toBe('White pawn d4 to e5, taking a pawn.');
  expect(saidMove('4k3/8/8/8/8/8/8/5RK1 b - - 1 1', ['e1', 'g1'])).toBe('White castles short.');
  expect(saidMove('Q3k3/8/8/8/8/8/8/4K3 b - - 0 1', ['a7', 'a8'], '4k3/P7/8/8/8/8/8/4K3 w - - 0 1'))
    .toBe('White pawn a7 to a8, now a queen. Check.');
  expect(saidMove('rnb1kbnr/pppp1ppp/8/4p3/6Pq/5P2/PPPPP2P/RNBQKBNR w KQkq - 1 3', ['d8', 'h4'])).toBe('Black queen d8 to h4. Checkmate.');
  // An earlier position that does not fit the move is not believed.
  expect(saidMove(e4, ['e2', 'e4'], '8/8/8/8/8/8/8/8 w - - 0 1')).toBe('White pawn e2 to e4.');
  expect(saidMove(START_FEN, ['e2', 'e4'])).toBe('');
});
