import type { Game } from './types';

/** A game on one phone between two people is yours only if you say you played in it. */
export const yours = (g: Game) => g.source !== 'local' || !!g.mine;
