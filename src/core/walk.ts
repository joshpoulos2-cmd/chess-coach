import { replay, uciOf } from './chess';
import { findClue } from './clue';
import type { Puzzle } from './types';
import { whyLine, type Mark } from './why';

/** One step of the explanation: the position after `ply` half-moves of the line. */
export interface WalkStep { ply: number; kind: 'clue' | 'you' | 'them'; text: string; san: string; marks: Mark[] }

export interface Walk { fens: string[]; line: string[]; steps: WalkStep[]; result: string | null; reason: string }

/** `line` starts with the opponent's move that sets the puzzle up. */
export function buildWalk(puzzle: Puzzle, line: string[]): Walk {
  const { fens, sans, chess } = replay(puzzle.fen, line);
  const played = chess.history({ verbose: true }).map(uciOf);
  const why = whyLine(puzzle.fen, played);
  const them = puzzle.fen.split(' ')[1] === 'w' ? 'White' : 'Black';
  const clue = findClue(fens[1]!, played.slice(1), { fen: puzzle.fen, move: played[0]! }, puzzle.themes);
  const steps: WalkStep[] = [{ ply: 1, kind: 'clue', san: '', text: clue?.text ?? '', marks: clue?.marks ?? [] }];
  for (let ply = 2; ply <= played.length; ply++) {
    const i = ply / 2 - 1;
    const san = sans[ply - 1]!;
    steps.push(ply % 2 === 0
      ? { ply, kind: 'you', san, text: why.moves[i]!, marks: why.marks[i]! }
      : { ply, kind: 'them', san, text: `${them} replies ${san}.`, marks: [] });
  }
  return { fens, line: played, steps, result: why.result, reason: why.reason };
}
