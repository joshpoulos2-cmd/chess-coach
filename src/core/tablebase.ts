import { Chess } from 'chess.js';
import { uciOf } from './chess';
import type { Lichess, Lookup } from './lichess';

/** Perfect results for positions with seven pieces or fewer, from the Lichess tablebase. */

/** From the point of view of whoever is choosing. 'save' and 'luck' are draws only because of the fifty move rule. */
export type Outcome = 'win' | 'save' | 'draw' | 'luck' | 'loss' | 'unknown';
export interface TbMove { uci: string; san: string; outcome: Outcome; /** Mate in this many moves. */ mate: number | null }
export interface Tablebase { outcome: Outcome; moves: TbMove[] }

export const inTablebase = (fen: string) => {
  const [board, , castling] = fen.split(' ');
  return board!.replace(/[^a-z]/gi, '').length <= 7 && castling === '-';
};

/** The service's categories, for the side to move. A cursed win or blessed loss is a draw under the fifty move rule. */
function outcomeOf(category: unknown): Outcome {
  switch (category) {
    case 'win': case 'syzygy-win': case 'maybe-win': return 'win';
    case 'cursed-win': return 'luck';
    case 'draw': return 'draw';
    case 'blessed-loss': return 'save';
    case 'loss': case 'syzygy-loss': case 'maybe-loss': return 'loss';
    default: return 'unknown';
  }
}
const flip: Record<Outcome, Outcome> = { win: 'loss', loss: 'win', draw: 'draw', save: 'luck', luck: 'save', unknown: 'unknown' };

export function parseTablebase(body: string, fen: string): Tablebase | null {
  const j = JSON.parse(body);
  if (!Array.isArray(j?.moves)) return null;
  const moves = j.moves.flatMap((m: any): TbMove[] => {
    try {
      const made = new Chess(fen).move(String(m.san));
      // Each move is described for the opponent, who moves next.
      const outcome = flip[outcomeOf(m.category)];
      const mate = typeof m.dtm === 'number' && (outcome === 'win' || outcome === 'loss') ? Math.ceil((Math.abs(m.dtm) + 1) / 2) : null;
      return [{ uci: uciOf(made), san: made.san, outcome, mate }];
    } catch { return []; }
  });
  return { outcome: outcomeOf(j.category), moves };
}

export const fetchTablebase = (client: Lichess, fen: string, signal?: AbortSignal): Promise<Lookup<Tablebase>> => {
  const query = fen.split(' ').slice(0, 5).concat('1').join(' ');
  return client.get(`https://tablebase.lichess.ovh/standard?fen=${encodeURIComponent(query)}`,
    (body) => parseTablebase(body, fen), { signal });
};

export const OUTCOME_WORD: Record<Outcome, string> = {
  win: 'Wins', draw: 'Draws', loss: 'Loses', luck: 'Draw by 50 moves', save: 'Draw by 50 moves', unknown: 'Unknown',
};

export function verdict(outcome: Outcome, turn: 'w' | 'b'): string {
  const me = turn === 'w' ? 'White' : 'Black';
  const them = turn === 'w' ? 'Black' : 'White';
  switch (outcome) {
    case 'win': return `${me} wins with best play.`;
    case 'loss': return `${them} wins with best play.`;
    case 'draw': return 'A draw with best play.';
    case 'luck': return `${me} is winning, but the fifty move rule makes it a draw.`;
    case 'save': return `${them} is winning, but the fifty move rule makes it a draw.`;
    default: return 'The result here is not known.';
  }
}
