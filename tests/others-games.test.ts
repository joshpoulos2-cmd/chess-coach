// Games of other people must not be counted as yours.
import { describe, expect, it } from 'vitest';
import { readPgnFile } from '../src/core/importGames';
import { outcome } from '../src/core/library';
import { isMine } from '../src/core/mistakes';
import { waitingGames } from '../src/core/reviewQueue';
import { yours } from '../src/core/yours';
import type { Game } from '../src/core/types';

const pgn = (white: string, black: string) =>
  `[Event "x"]\n[White "${white}"]\n[Black "${black}"]\n[Result "1-0"]\n\n1. e4 e5 2. Bc4 Nc6 3. Qh5 Nf6 4. Qxf7# 1-0`;

describe('a PGN file with other people in it', () => {
  it('counts only the games with your name in them', async () => {
    const games = await readPgnFile(`${pgn('Me', 'Sam')}\n\n${pgn('Kim', 'Lee')}`, 'Me', 'white');
    const theirs = games.find((g) => g.white === 'Kim')!;
    const own = games.find((g) => g.white === 'Me')!;
    expect([yours(own), isMine(own), outcome(own)]).toEqual([true, true, 'won']);
    expect([yours(theirs), isMine(theirs), outcome(theirs)]).toEqual([false, false, 'open']);
    const all = Object.fromEntries(games.map((g) => [g.id, g]));
    expect(waitingGames(all).map((g) => g.id)).toEqual([own.id]);
  });

  it('answers the same everywhere for a pasted game, marked or not', () => {
    const pasted = { source: 'pgn' } as Game;
    expect([yours(pasted), isMine(pasted)]).toEqual([false, false]);
    expect([yours({ ...pasted, mine: true }), isMine({ ...pasted, mine: true })]).toEqual([true, true]);
  });
});
