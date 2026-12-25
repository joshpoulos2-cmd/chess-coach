/** A game against a bot or the coach, built from the choices on a setup screen. */
import { START_FEN } from './chess';
import { newClock, type TimeControl } from './clock';
import type { Color, CurrentGame } from './types';

export type ColourChoice = Color | 'random';

export interface GameChoice {
  elo: number;
  bot?: string;
  colour: ColourChoice;
  coach: boolean;
  /** A game with the coach: everything on, never rated, no clock. */
  lesson?: boolean;
  /** Any aid on makes the game unrated. */
  aided: boolean;
  control: TimeControl | null;
  /** A repertoire line to start from: the side it belongs to and the moves already played. */
  opening?: { side: Color; moves: string[] };
}

export function newGame(c: GameChoice, id: string, now: number, rng: () => number = Math.random): CurrentGame {
  const userColor = c.opening?.side ?? (c.colour === 'random' ? (rng() < 0.5 ? 'white' : 'black') : c.colour);
  const moves = c.opening?.moves ?? [];
  return {
    id, startedAt: now, userColor, botElo: c.elo, ...(c.bot ? { bot: c.bot } : {}), coach: c.lesson || c.coach,
    rated: !c.lesson && !c.opening && !c.aided, startFen: START_FEN, moves, from: moves.length,
    ...(c.lesson ? { lesson: true } : {}),
    ...(c.control && !c.lesson ? { clock: newClock(c.control, moves.length) } : {}),
  };
}
