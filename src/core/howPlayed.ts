// The rating a finished game looked like, for either side of it.
import { replay } from './chess';
import { category, parseControl, type Category } from './clock';
import { playedLike } from './played';
import { idleRd, ratingOf, RD_START } from './rating';
import type { Color, Game, GameReview, Profile } from './types';
import { yours } from './yours';

/** Your rating as it stands, and how unsure it is, to be kept with a game of yours. */
export function ratingNow(p: Profile, cat: Category, now = Date.now()) {
  const r = ratingOf(p, cat);
  return { myElo: r.elo, myRd: Math.round(idleRd(r.rd ?? RD_START, r.t, now)) };
}

export const gameCategory = (g: Game): Category => g.category ?? category(parseControl(g.control ?? ''));

/**
 * Null for a side where nothing can be said: too little was still open, the game was not yours, or the
 * rating that side came with is not known. A game saved without your rating is weighed against today's.
 */
export function gameRatings(game: Game, review: GameReview, profile: Profile): Record<Color, number | null> {
  if (!yours(game)) return { white: null, black: null };
  const { fens } = replay(game.startFen, game.moves);
  const of = (color: Color) => {
    const own = color === game.userColor;
    const kept = own ? game.myElo ?? game.userElo : game.botElo ?? game.oppElo;
    const rating = kept ?? (own ? ratingOf(profile, gameCategory(game)).elo : undefined);
    if (rating === undefined) return null;
    const rd = own ? game.myRd ?? (kept === undefined ? RD_START : 0) : 0;
    return playedLike({ review, fens, side: color === 'white' ? 'w' : 'b', rating, rd, helped: game.helped });
  };
  return { white: of('white'), black: of('black') };
}
