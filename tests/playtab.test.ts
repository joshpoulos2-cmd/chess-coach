import { describe, expect, test } from 'vitest';
import { BOTS } from '../src/core/bots';
import { START_FEN } from '../src/core/chess';
import { byLevel, levelOf } from '../src/core/levels';
import { newGame, type GameChoice } from '../src/core/newGame';

describe('levels', () => {
  test('bands by rating', () => {
    expect([400, 999, 1000, 1499, 1500, 2000, 2500, 3000].map(levelOf))
      .toEqual(['Beginner', 'Beginner', 'Intermediate', 'Intermediate', 'Advanced', 'Master', 'Engine', 'Engine']);
  });
  test('every bot is in exactly one level', () => {
    const ids = byLevel(BOTS).flatMap(([, list]) => list.map((b) => b.id));
    expect(ids.sort()).toEqual(BOTS.map((b) => b.id).sort());
  });
  test('empty levels are left out', () => expect(byLevel([])).toEqual([]));
});

describe('new game', () => {
  const choice: GameChoice = { elo: 1000, colour: 'random', coach: false, aided: false, control: null };
  test('plain rated game', () => {
    const g = newGame(choice, 'a', 1, () => 0.9);
    expect(g).toMatchObject({ userColor: 'black', rated: true, moves: [], startFen: START_FEN, botElo: 1000 });
    expect(g.clock).toBeUndefined();
    expect(g.bot).toBeUndefined();
  });
  test('aids make it unrated, a clock and a bot are kept', () => {
    const g = newGame({ ...choice, aided: true, bot: 'ravi', colour: 'white', control: { base: 180, inc: 2 } }, 'a', 1);
    expect(g).toMatchObject({ rated: false, bot: 'ravi', userColor: 'white', clock: { base: 180_000, inc: 2000 } });
  });
  test('a repertoire start takes its side and is unrated', () => {
    const g = newGame({ ...choice, colour: 'white', opening: { side: 'black', moves: ['e2e4', 'c7c5'] } }, 'a', 1);
    expect(g).toMatchObject({ userColor: 'black', rated: false, from: 2, moves: ['e2e4', 'c7c5'] });
  });
});
