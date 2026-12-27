import { Chess, type Move } from 'chess.js';
import { parseUci, tryMove, uciOf } from './chess';
import type { Puzzle } from './types';

export type Outcome = 'wrong' | 'correct' | 'solved';

/** Lichess puzzle format: the FEN is before the opponent's first move. */
export class PuzzleRun {
  chess: Chess;
  index = 0;
  solved = false;
  failed = false;
  usedHelp = false;
  last: Move | null = null;

  constructor(public puzzle: Puzzle) {
    this.chess = new Chess(puzzle.fen);
  }

  /** The side the user plays. */
  get color(): 'white' | 'black' {
    return this.puzzle.fen.split(' ')[1] === 'w' ? 'black' : 'white';
  }

  /** Plays the opponent's move when it is their turn in the line. */
  advance(): Move | null {
    if (this.solved || this.index % 2 !== 0) return null;
    const u = this.puzzle.moves[this.index];
    const m = u ? tryMove(this.chess, u) : null;
    if (m) { this.index++; this.last = m; }
    return m;
  }

  get waiting() { return !this.solved && this.index % 2 === 0; }
  get expected(): string | undefined { return this.puzzle.moves[this.index]; }

  attempt(uci: string): Outcome {
    if (this.solved || this.waiting) return 'wrong';
    const probe = new Chess(this.chess.fen());
    const m = tryMove(probe, uci);
    if (!m) return 'wrong';
    const mates = probe.isCheckmate();
    if (uciOf(m) !== this.expected && !mates) {
      this.failed = true;
      return 'wrong';
    }
    this.last = this.chess.move(parseUci(uci));
    this.index++;
    if (mates || this.index >= this.puzzle.moves.length) {
      this.solved = true;
      return 'solved';
    }
    return 'correct';
  }

  /** Square of the piece to move. Counts as help. */
  hint(): string | undefined {
    this.usedHelp = true;
    return this.expected?.slice(0, 2);
  }

  /** Score for Elo: clean solve 1, anything else 0. */
  get score(): 0 | 1 { return this.solved && !this.failed && !this.usedHelp ? 1 : 0; }
}

/** Nothing has been done to the puzzle on screen, and nothing recorded: only then may the last one be looked at. */
export const untouched = (at: { status: string; moved: boolean; hint: number; reported: boolean }) =>
  !at.moved && !at.hint && !at.reported && (at.status === 'waiting' || at.status === 'your');

/** The whole line played out. */
export function playedOut(puzzle: Puzzle): PuzzleRun {
  const run = new PuzzleRun(puzzle);
  while (!run.solved) {
    if (run.waiting ? !run.advance() : !run.expected || run.attempt(run.expected) === 'wrong') break;
  }
  return run;
}
