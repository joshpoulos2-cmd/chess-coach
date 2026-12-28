import { expect, test } from 'vitest';
import { replay, START_FEN } from '../src/core/chess';
import { gameRatings, ratingNow } from '../src/core/howPlayed';
import type { Game, GameReview, MoveClass, Profile } from '../src/core/types';

const LINE = 'e2e4 e7e5 g1f3 b8c6 f1c4 f8c5 c2c3 g8f6 d2d3 d7d6 e1g1 e8g8 f1e1 a7a6 a2a4 c5a7 h2h3 h7h6 b1d2 f8e8'.split(' ');
const { fens } = replay(START_FEN, LINE);
const review: GameReview = {
  evals: fens.map(() => ({ cp: 20, mate: null })), accuracy: { white: 80, black: 80 },
  moves: LINE.map((uci) => ({ san: uci, uci, best: '', bestSan: '', cls: 'good' as MoveClass, drop: 1, accuracy: 90, note: '' })),
};
const game: Game = {
  id: 'g', t: 1, source: 'bot', white: 'You', black: 'Bot', result: '1-0', userColor: 'white',
  startFen: START_FEN, moves: LINE, botElo: 900,
};
const profile = { elo: { play: 1000, puzzle: 1000 }, count: { play: 5, puzzle: 0 } } as Profile;

test('your side is weighed against your rating and theirs against the bot\'s', () => {
  const r = gameRatings({ ...game, myElo: 1400, myRd: 50 }, review, profile);
  expect(r.white!).toBeGreaterThan(r.black!);
});

test('a game saved before ratings were kept is weighed against today\'s', () => {
  expect(gameRatings(game, review, profile).white).not.toBeNull();
});

test('nothing is said of a game that was not yours, of an unknown opponent, or of too few moves', () => {
  expect(gameRatings({ ...game, source: 'local' }, review, profile)).toEqual({ white: null, black: null });
  expect(gameRatings({ ...game, source: 'friend', botElo: undefined }, review, profile).black).toBeNull();
  expect(gameRatings({ ...game, helped: fens.filter((_, i) => i % 2 === 0) }, review, profile).white).toBeNull();
});

test('the rating kept with a game has its uncertainty', () => {
  expect(ratingNow(profile, 'none')).toEqual({ myElo: 1000, myRd: 200 });
});
