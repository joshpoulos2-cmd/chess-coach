import { describe, expect, it } from 'vitest';
import { readBackup } from '../src/core/backup';
import { START_FEN } from '../src/core/chess';
import { lineFrom, moveNumber, outcome, quietLength } from '../src/core/lines';
import { reviseCards } from '../src/core/deepCards';
import { squareAt, toggle } from '../src/core/shapes';
import { duration, longestSentence, quickSentence, shortTime, timeFacts, timeSpent } from '../src/core/timeUse';
import { pgnToGame } from '../src/core/importGames';
import type { Card, Game, GameReview, MoveClass } from '../src/core/types';
import type { Tx } from '../src/core/store';

const even = { cp: 0, mate: null };

describe('lines', () => {
  it('numbers moves from either side', () => {
    expect([0, 1, 2].map((i) => moveNumber(START_FEN, i))).toEqual(['1.', '', '2.']);
    const black = START_FEN.replace(' w ', ' b ');
    expect([0, 1].map((i) => moveNumber(black, i))).toEqual(['1...', '2.']);
  });
  it('plays a line as far as its captures go', () => {
    const fen = 'rnbqkbnr/ppp1pppp/8/3p4/4P3/8/PPPP1PPP/RNBQKBNR w KQkq - 0 2';
    const pv = ['e4d5', 'd8d5', 'b1c3', 'd5a5', 'g1f3', 'g8f6', 'd2d4'];
    expect(quietLength(fen, pv, 1)).toBe(2);
    expect(quietLength(fen, pv)).toBe(4);
    expect(lineFrom(fen, ['e4d5', 'zz']).sans).toEqual(['exd5']);
  });
  it('counts what a line wins and loses on the board', () => {
    // The bishop is taken and nothing comes back.
    const hang = lineFrom('4k3/8/8/3p4/8/8/5B2/4K3 w - - 0 1', ['f2e3']);
    expect(outcome(hang, even, true)).toMatch(/^No material changes hands/);
    const lost = lineFrom('4k3/8/8/8/3p4/8/5B2/4K3 w - - 0 1', ['f2g3', 'd4d3']);
    expect(outcome(lost, even, true)).toMatch(/No material/);
    const taken = lineFrom('4k3/8/8/4p3/8/8/5B2/4K3 w - - 0 1', ['f2g3', 'e5e4', 'g3f4', 'e4e3', 'f4e3']);
    expect(outcome(taken, even, true)).toBe('By the end of this line you are a pawn up.');
    const gift = lineFrom('4k3/8/8/4p3/8/8/5B2/4K3 w - - 0 1', ['f2d4', 'e5d4']);
    expect(outcome(gift, even, true)).toBe('By the end of this line you are a bishop down.');
    expect(outcome(gift, even, false)).toBe('By the end of this line White is a bishop down.');
  });
  it('describes a trade and mate', () => {
    const trade = lineFrom('4k3/8/2p5/3n4/8/2N5/8/4K3 w - - 0 1', ['c3d5', 'c6d5']);
    expect(outcome(trade, even, true)).toMatch(/^Pieces are exchanged and material ends level\./);
    const fool = lineFrom(START_FEN, ['f2f3', 'e7e5', 'g2g4', 'd8h4']);
    expect(outcome(fool, { cp: -9990, mate: 0 }, true)).toBe('The line ends with you checkmated.');
    expect(outcome(lineFrom(START_FEN, ['f2f3']), { cp: -9900, mate: -3 }, true)).toBe('The engine finds a forced mate for your opponent.');
  });
  it('cancels like for like and says what is left', () => {
    const line = lineFrom('4k3/8/2p5/3p4/8/2N5/8/4K3 w - - 0 1', ['c3d5', 'c6d5']);
    expect(outcome(line, even, true)).toBe('By the end of this line you have given up a knight for a pawn. That is 2 points of material lost.');
  });
});

const reviewOf = (classes: MoveClass[]): GameReview => ({
  evals: [], accuracy: { white: 0, black: 0 },
  moves: classes.map((cls) => ({ san: 'Nf3', uci: 'g1f3', best: 'b1c3', bestSan: 'Nc3', cls, drop: 0, accuracy: 0, note: `graded ${cls}` })),
});
const timed = (clocks: number[], extra: Partial<Game> = {}): Game => ({
  id: 'g', t: 0, source: 'bot', white: 'a', black: 'b', result: '*', userColor: 'white', startFen: START_FEN,
  moves: clocks.map(() => 'e2e4'), control: '60+1', clocks, ...extra,
});

describe('time use', () => {
  it('works out each move from the clock after it', () => {
    expect(timeSpent(timed([60, 55, 50.5, 54]))).toEqual([null, 6, 10.5, 2]);
  });
  it('says nothing without a clock', () => {
    expect(timeSpent(timed([50, 50], { control: undefined }))).toBeNull();
    expect(timeSpent(timed([50], { moves: ['e2e4', 'e7e5'] }))).toBeNull();
    expect(timeSpent(timed([60, 60]))).toBeNull();
    expect(timeSpent({ ...timed([]), clocks: undefined })).toBeNull();
  });
  it('reads the clocks of an imported game', () => {
    const g = pgnToGame('[TimeControl "180+2"]\n\n1. e4 {[%clk 0:03:00]} e5 {[%clk 0:02:50]} 2. Nf3 {[%clk 0:01:59.5]} Nc6 {[%clk 0:02:51]} *', 'pgn');
    expect(timeSpent(g)).toEqual([null, 12, 62.5, 1]);
  });
  it('counts your quick moves and finds your longest think', () => {
    const g = timed([59, 55, 58, 50, 30, 49]);
    const spent = timeSpent(g)!;
    const facts = timeFacts(g, reviewOf(['best', 'blunder', 'mistake', 'good', 'blunder', 'good']), spent)!;
    expect(facts).toMatchObject({ timed: 3, quick: [0, 2], quickErrors: [2], longest: 4 });
    expect(quickSentence(facts)).toBe('You played 2 of your 3 timed moves in under 3 seconds. 1 of them was a mistake.');
    expect(longestSentence(reviewOf(['best', 'good', 'good', 'good', 'blunder']), spent, 4, '3. Nf3'))
      .toBe('Your longest think was 29 s, on 3. Nf3. The review\'s grade for it: blunder. The engine preferred Nc3.');
  });
  it('writes times', () => {
    expect([duration(2.44), duration(41.2), duration(72), duration(120)]).toEqual(['2.4 s', '41 s', '1 min 12 s', '2 min']);
    expect([shortTime(4), shortTime(72)]).toEqual(['4s', '1:12']);
  });
});

describe('drawing', () => {
  it('adds, recolours and removes shapes', () => {
    const a = toggle([], { from: 'e2', to: 'e4', color: 'green' });
    expect(toggle(a, { from: 'e2', to: 'e4', color: 'red' })).toEqual([{ from: 'e2', to: 'e4', color: 'red' }]);
    expect(toggle(a, { from: 'e2', to: 'e4', color: 'green' })).toEqual([]);
    expect(toggle(a, { from: 'e2', color: 'green' })).toHaveLength(2);
  });
  it('finds the square under a point from either side', () => {
    expect(squareAt(0, 0, 'white')).toBe('a8');
    expect(squareAt(0.99, 0.99, 'white')).toBe('h1');
    expect(squareAt(0, 0, 'black')).toBe('h1');
    expect(squareAt(1, 0.5, 'white')).toBeNull();
    expect(squareAt(-0.01, 0.5, 'white')).toBeNull();
  });
});

describe('after a deep review', () => {
  const card = (i: number): Card => ({ id: `m:g:${i}`, fsrs: { due: 1 } as never, created: 0, data: { kind: 'mistake', fen: START_FEN, accept: ['a2a3'], best: 'a2a3', note: 'old', gameId: 'g' } });
  it('drops cards for moves no longer graded mistakes and refreshes the rest', () => {
    const cards = { 'm:g:0': card(0), 'm:g:1': card(1), 'm:g:2': card(2), 'm:other:0': { ...card(0), id: 'm:other:0' } };
    const removed: string[] = [];
    const saved: Card[] = [];
    reviseCards({ data: { cards }, card: (c: Card) => saved.push(c), uncard: (id: string) => removed.push(id) } as unknown as Tx,
      'g', reviewOf(['good', 'blunder', 'mistake']), [{ ...card(1), data: { ...card(1).data, accept: ['b2b3'], note: 'new' } as Card['data'] }]);
    expect(removed).toEqual(['m:g:0']);
    expect(saved.map((c) => [c.id, (c.data as { note: string }).note])).toEqual([['m:g:1', 'new'], ['m:g:2', 'graded mistake']]);
  });
  it('rejects a backup with a broken review flag', () => {
    const file = (deep: unknown) => JSON.stringify({ app: 'chess-coach', schema: 1, exportedAt: 1, data: { games: { g: { id: 'g', t: 1, moves: [], startFen: START_FEN, review: { deep } } } } });
    expect(() => readBackup(file('yes'))).toThrow();
  });
});
