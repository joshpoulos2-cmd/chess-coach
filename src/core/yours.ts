import type { Game } from './types';

/**
 * A game on one phone, or from pasted PGN, may be other people's: it is yours only when marked so.
 * Everything that counts your games asks here.
 */
export const yours = (g: Game) => (g.source !== 'pgn' && g.source !== 'local') || !!g.mine;
